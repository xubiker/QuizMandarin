from pathlib import Path
import shutil
import runpy
from unittest.mock import patch
import tempfile
import unittest
import build


class BuildTests(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.course = Path(tmp.name) / "My course"
        self.bank = self.course / "My course.md"
        self.output = self.course / "output"
        self.course.mkdir()
        # Exercise the full demo in catalog and validation tests.
        self.bank.write_text(
            (build.ROOT / "examples/categories.md")
            .read_text(encoding="utf-8")
            .replace("# Квиз", "# My course"),
            encoding="utf-8",
        )

    def test_template(self):
        data = build.build(self.bank, self.output)
        self.assertEqual(len(data["questions"]), 18)
        self.assertEqual(len(data["categories"]), 3)
        self.assertEqual([level["bonus"] for level in data["levels"]], [1, 1, 1])
        self.assertNotIn(
            "__SCRIPT__", (self.output / "board.html").read_text(encoding="utf-8")
        )

    def test_simple_demo(self):
        data, cards = build.load_course(build.ROOT / "examples/simple.md")
        self.assertTrue(data["flat"])
        self.assertEqual(len(cards), 5)
        self.assertEqual([level["points"] for level in data["levels"]], [100])
        self.assertEqual(len(data["groups"][0]["ids"]), 5)

    def test_header_options(self):
        for settings, body, expected in [
            ("Баллы: 25", "- Q\n> A", [25]),
            ("Баллы: 10, 20", "### 10\n- Q\n> A\n### 20\n- X\n> Y", [10, 20]),
            ("Категории: A; B\nБаллы: 50", "## B\n- Q\n> A\n## A\n- X\n> Y", [50]),
        ]:
            self.bank.write_text(
                f"---\n{settings}\n---\n# Тест\n{body}\n", encoding="utf-8"
            )
            data, _ = build.load_course(self.bank)
            self.assertEqual([l["points"] for l in data["levels"]], expected)
        self.assertEqual(data["categories"], ["A", "B"])
        self.assertEqual(data["questions"]["1.1.1"], "X")

    def test_only_top_level(self):
        subdir = self.course / "old"
        subdir.mkdir()
        (subdir / "questions.md").write_text("ignored", encoding="utf-8")
        self.assertEqual(build.course_files(self.course), [self.bank])

    def test_boundary(self):
        self.bank.write_text(
            "# Course\n## 1. Topic\n### 1.1 · 25 баллов\n"
            "**[1.1.1]** Q </script><script>unexpected()\n"
            "> **Ответ.** secret-answer\n> *private-source*\n",
            encoding="utf-8",
        )
        data = build.build(self.bank, self.output)
        self.assertEqual(data["title"], "Course")
        self.assertEqual(data["levels"][0]["points"], 25)
        board = (self.output / "board.html").read_text(encoding="utf-8")
        host = (self.output / "host.html").read_text(encoding="utf-8")
        self.assertNotIn("</script><script>unexpected()", board)
        for value in ("secret-answer", "private-source"):
            self.assertNotIn(value, board)
            self.assertIn(value, host)

    def test_reject_private_outputs_in_repository(self):
        with self.assertRaises(ValueError):
            build.build(self.bank, build.ROOT / "demo")

    def test_invalid_settings(self):
        original = self.bank.read_text(encoding="utf-8")
        for opt in ("Порог: 0", "100: 0 с", "100: 60 с, -1 бонус", "999: 5 с"):
            self.bank.write_text(original.replace("Порог: 600", opt), encoding="utf-8")
            with self.assertRaises(ValueError):
                build.build(self.bank, self.output)

    def test_single_file_courses(self):
        folder = self.course / "flat"
        folder.mkdir()
        for name in ("А", "Б"):
            (folder / f"{name}.md").write_text(
                f"---\nГод: 2026\nПорог: 400\n100: 30 с, 2 бонуса\n---\n"
                f"# {name}\n## Тема\n### 100\n- Вопрос\n> Ответ\n",
                encoding="utf-8",
            )
        data = build.build(folder, self.output)
        self.assertEqual([c["title"] for c in data], ["А", "Б"])
        self.assertEqual(data[0]["goal"], 400)
        self.assertEqual(data[0]["year"], "2026")
        self.assertEqual(
            data[0]["levels"], [dict(points=100, seconds=30, bonus=2, questions=1)]
        )

    def test_validation(self):
        good = self.bank.read_text(encoding="utf-8")
        for old, new in [
            ("### 100", "### 0"),
            ("> Африка.", ""),
            ("### 100", "### сто"),
        ]:
            self.bank.write_text(good.replace(old, new), encoding="utf-8")
            with self.assertRaises(ValueError):
                build.load_course(self.bank)

    def test_new_prices_and_levels(self):
        self.bank.write_text(
            "# My course\n## 1. A\n### 1.1 · 10 баллов\n**[1.1.1]** Q\n> **Ответ.** A\n"
            "## 2. B\n### 2.4 · 50 баллов\n**[2.4.1]** Q2\n> **Ответ.** B\n",
            encoding="utf-8",
        )
        data = build.build(self.bank, self.output)
        self.assertEqual([l["points"] for l in data["levels"]], [10, 50])
        self.assertEqual([len(g["ids"]) for g in data["groups"]], [1, 0, 0, 1])

    def test_catalog(self):
        other = self.course / "physics.md"
        other.write_text(
            "# Физика\n## 7. Тема\n### 7.4 · 50 баллов\n"
            "**[7.4.2]** Q\n> **Ответ.** private-only\n",
            encoding="utf-8",
        )
        data = build.build(self.course, self.output)
        self.assertEqual([b["title"] for b in data], ["My course", "Физика"])
        self.assertEqual(data[1]["numbers"], [7])
        self.assertEqual(data[1]["groups"][0]["ids"], ["7.4.2"])
        for file in ("host.html", "board.html"):
            text = (self.output / file).read_text(encoding="utf-8")
            self.assertEqual("private-only" in text, file == "host.html")
            self.assertIn("Физика", text)
            self.assertNotIn("__BANKS__", text)
            self.assertNotIn("__DECK__", text)
        self.assertEqual(build.build(self.bank, self.output), data[0])

    def test_duplicate_titles(self):
        other = self.course / "second.md"
        other.write_bytes(self.bank.read_bytes())
        with self.assertRaisesRegex(ValueError, "Повтор названия"):
            build.build(self.course, self.output)
        self.assertFalse(self.output.exists())

    def test_placement(self):
        data = build.build(self.bank, self.output)
        ids = [qid for g in data["groups"] for qid in g["ids"]]
        self.assertNotIn(None, ids)
        self.assertCountEqual(ids, data["questions"])
        self.assertFalse(any(g.get("bonus") for g in data["groups"]))

        self.assertEqual([l["questions"] for l in data["levels"]], [6, 6, 6])

    def test_bonus_chance(self):
        def load(setting):
            self.bank.write_text(
                f"---\n100: 60 с, 1 бонус\n{setting}---\n# Тест\n- Q\n> A\n",
                encoding="utf-8",
            )
            return build.load_course(self.bank)[0]

        original = load("")
        self.assertEqual(original["bonusChance"], 0.05)
        for value, expected in [("0%", 0), ("7,5%", 0.075), ("12", 0.12), ("100%", 1)]:
            course = load(f"Шанс бонуса: {value}\n")
            self.assertEqual(course["bonusChance"], expected)
            self.assertEqual(course["version"], original["version"])
        for invalid in ["-5%", "100.1%", "да", "5%%"]:
            with self.assertRaisesRegex(ValueError, "Шанс бонуса"):
                load(f"Шанс бонуса: {invalid}\n")

    def test_bonus_across_topics(self):
        self.bank.write_text(
            "---\n100: 20 с, 2 бонуса\n200: 40 с\n---\n# Тест\n## A\n### 100\n- Q\n> A\n### 200\n- X\n> Y\n## B\n### 100\n- Z\n> W\n",
            encoding="utf-8",
        )
        course, _ = build.load_course(self.bank)
        self.assertEqual(
            [(l["questions"], l["bonus"]) for l in course["levels"]], [(2, 2), (1, 0)]
        )
        self.assertFalse(any("bonus" in group for group in course["groups"]))

    def test_empty_catalog(self):
        folder = self.course / "empty"
        folder.mkdir()
        with self.assertRaisesRegex(ValueError, "нет викторин"):
            build.build(folder, self.output)

    def test_markdown_only(self):
        with self.assertRaisesRegex(ValueError, "Markdown"):
            build.build(self.course / "questions.txt", self.output)

    def test_automatic_numbers(self):
        self.bank.write_text(
            "# Курс\n## А\n### 200\n- Первый\n  > Ответ\n  > *Лекция*\n"
            "- Второй\n  > Ответ\n## Б\n### 100 баллов\n- Третий\n> Ответ\n"
            "### 200\n- Четвёртый\n> Ответ\n",
            encoding="utf-8",
        )
        course, cards = build.load_course(self.bank)
        self.assertFalse(course.get("flat"))
        self.assertEqual(course["categories"], ["А", "Б"])
        self.assertEqual([l["points"] for l in course["levels"]], [100, 200])
        self.assertEqual(list(cards), ["1.2.1", "1.2.2", "2.1.1", "2.2.1"])
        self.assertEqual(cards["1.2.1"]["s"], "Лекция")

    def test_topic_and_theme(self):
        self.bank.write_text(
            "---\nОформление: зимнее\n---\n# Курс\n## Тема | Пояснение\n"
            "### 100\n- Вопрос\n> Ответ\n",
            encoding="utf-8",
        )
        data, _ = build.load_course(self.bank)
        self.assertEqual(data["subtitles"], ["Пояснение"])
        self.assertEqual(data["categories"], ["Тема"])
        self.assertTrue(data["festive"])

    def test_theme_does_not_reshuffle(self):
        course, _ = build.load_course(self.bank)
        text = self.bank.read_text(encoding="utf-8")
        self.bank.write_text(
            text.replace("---", "---\nОформление: зимнее", 1), encoding="utf-8"
        )
        winter, _ = build.load_course(self.bank)
        self.assertTrue(winter["festive"])
        self.assertEqual(course["version"], winter["version"])
        self.assertEqual(course["groups"], winter["groups"])

    def test_missing_answer_location(self):
        self.bank.write_text(
            "# Курс\n## Тема\n### 100\n- Вопрос?\n- Ещё?\n> Да", encoding="utf-8"
        )
        with self.assertRaisesRegex(ValueError, "Строка 4"):
            build.load_course(self.bank)

    def test_line_number_after_settings(self):
        self.bank.write_text(
            "---\nБаллы: 100\n---\n# Курс\n- Вопрос?\n", encoding="utf-8"
        )
        with self.assertRaisesRegex(ValueError, "Строка 5"):
            build.load_course(self.bank)

    def test_formulas_are_private_in_answers(self):
        self.bank.write_text(
            "# Test\n## A\n### 100\n- $x^2$ and `$code$`\n  $$y=2$$\n> $y^3$\n",
            encoding="utf-8",
        )
        data = build.build(self.bank, self.output)
        self.assertEqual(set(data["math"]), {"$x^2$", "$$y=2$$"})
        board = (self.output / "board.html").read_text(encoding="utf-8")
        phone = (self.output / "host.html").read_text(encoding="utf-8")
        self.assertNotIn("$y^3$", board)
        self.assertIn("$y^3$", phone)
        with self.assertRaisesRegex(ValueError, "формулу"):
            build.formulas([r"$\unknowncommand$"])

    def test_private_image_path(self):
        with self.assertRaisesRegex(ValueError, "data:image"):
            build.illustration("![Схема](../outside.png)")

    def test_phone_sounds(self):
        from serve import Relay

        relay = Relay()
        board = {"slot": "0:1", "audio": "ready", "ticket": "first"}
        relay.exchange("board", board)
        for invalid in ("win", "close", "timeout", "score", None):
            self.assertFalse(
                relay.exchange("phone", dict(ticket="first", sound=invalid))["accepted"]
            )
        for sound in ("yes", "no"):
            board["ticket"] = sound
            relay.exchange("board", board)
            command = dict(ticket=sound, sound=sound)
            self.assertTrue(relay.exchange("phone", command)["accepted"])
            self.assertFalse(relay.exchange("phone", command)["accepted"])
            self.assertEqual(relay.exchange("board", board)["sound"], sound)
            self.assertFalse(relay.exchange("phone", command)["accepted"])
            self.assertNotIn("sound", relay.exchange("board", board))

    def test_stale_phone_sound(self):
        from serve import Relay

        relay = Relay()
        board = dict(slot="0:1", audio="ready", ticket="old")
        command = dict(sound="yes", ticket="old")
        with patch("serve.time.monotonic", return_value=10):
            relay.exchange("board", board)
            self.assertTrue(relay.exchange("phone", command)["accepted"])
        with patch("serve.time.monotonic", return_value=15):
            self.assertNotIn("sound", relay.exchange("board", board))
        relay.exchange("board", board)
        self.assertTrue(relay.exchange("phone", command)["accepted"])
        self.assertNotIn("sound", relay.exchange("board", dict(board, ticket="new")))
        self.assertFalse(relay.exchange("phone", command)["accepted"])
        relay.exchange("board", {})
        self.assertFalse(relay.exchange("phone", command)["accepted"])

    def test_phone_cannot_change_game(self):
        from serve import Relay

        relay = Relay()
        view = dict(
            version="v1",
            game=2,
            slot="1:3",
            bonus=False,
            seconds=15,
            paused=True,
            used=["1:2"],
            review=False,
        )
        board = dict(view, players=[{"name": "Анна", "score": 100}], active=0, key="a")
        self.assertEqual(relay.exchange("board", board), {})
        for action in ("select", "correct", "pause", "closeCard"):
            self.assertEqual(
                relay.exchange("phone", {"key": "a", "action": action}), view
            )
            self.assertEqual(relay.exchange("board", board), {"phone": True})
        relay.phone_seen -= 5
        self.assertEqual(relay.exchange("board", board), {"phone": False})
        relay.updated -= 5
        self.assertEqual(relay.exchange("phone", {}), {})


class CliTests(unittest.TestCase):
    def test_local_server_without_network(self):
        import serve
        from contextlib import redirect_stdout
        from io import StringIO

        with tempfile.TemporaryDirectory() as directory:
            output = Path(directory)
            build.build(build.ROOT / "examples/simple.md", output)
            log = StringIO()
            with patch("serve.address", side_effect=OSError), patch(
                "serve.webbrowser.open"
            ) as browser, patch("serve.ThreadingHTTPServer") as http, redirect_stdout(
                log
            ):
                server = http.return_value.__enter__.return_value
                server.server_port = 8765
                serve.run(output)
            self.assertEqual(http.call_args.args[0][0], "127.0.0.1")
            server.serve_forever.assert_called_once()
            urls = {
                role: "http://127.0.0.1:8765" + path
                for path, role in server.links.items()
            }
            browser.assert_called_once_with(urls["board"])
            self.assertIn(urls["phone"], log.getvalue())
            self.assertIn("█", log.getvalue())
            self.assertNotEqual(urls["board"], urls["phone"])

    def test_saved_folder_and_updates(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            project = root / "project"
            project.mkdir()
            for file in ("quiz", "build.py"):
                shutil.copy(build.ROOT / file, project)
            for folder in ("src", "examples"):
                shutil.copytree(build.ROOT / folder, project / folder)

            main = runpy.run_path(str(project / "quiz"))["main"]

            def run(*args, ok=True):
                with patch("sys.argv", ["quiz", *args]), patch("serve.run") as server:
                    if ok:
                        main()
                        server.assert_called_once()
                        self.assertTrue(
                            (server.call_args.args[0] / "host.html").is_file()
                        )
                    else:
                        with self.assertRaises(ValueError):
                            main()
                        server.assert_not_called()

            courses = root / "Мои курсы"
            courses.mkdir()
            shutil.copy(project / "examples/simple.md", courses / "Физика.md")
            shutil.copy(project / "examples/categories.md", courses / "Вторая.md")
            with patch("builtins.input", return_value=str(courses)):
                run()
            run(str(project / "examples/simple.md"))
            single = project / "demo/simple"
            self.assertEqual({p.name for p in single.iterdir()}, {"board.html", "host.html"})
            self.assertNotIn("Квиз", (single / "board.html").read_text(encoding="utf-8"))
            run(str(project / "examples"))
            self.assertTrue((project / "demo" / "board.html").is_file())
            self.assertTrue((project / "demo" / "host.html").is_file())
            self.assertEqual(
                (project / ".quiz-folder").read_text().strip(), str(courses.resolve())
            )
            bank = courses / "Физика.md"
            bank.write_text(
                "# Физика\n## Силы\n### 100\n- Проверка\n> Ответ\n", encoding="utf-8"
            )
            run()
            board = courses / "output" / "board.html"
            good = board.read_text(encoding="utf-8")
            self.assertIn("Проверка", good)
            self.assertIn("Квиз", good)
            run(str(bank))
            one = courses / "output" / "Физика" / "board.html"
            self.assertNotIn("Квиз", one.read_text(encoding="utf-8"))
            self.assertEqual(board.read_text(encoding="utf-8"), good)
            run(str(courses))
            bank.write_text("# Не готово", encoding="utf-8")
            run(ok=False)
            self.assertEqual(board.read_text(encoding="utf-8"), good)
