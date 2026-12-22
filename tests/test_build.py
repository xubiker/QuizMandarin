from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import unittest
import build


class BuildTests(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.course = Path(tmp.name) / "My course"
        self.bank = self.course / "questions.md"
        self.output = self.course / "output"
        build.init_course(self.course)
        # Exercise the full demo in catalog and validation tests.
        self.bank.write_text(
            (build.ROOT / "example/quiz/questions.md")
            .read_text(encoding="utf-8")
            .replace("# Квиз", "# My course"),
            encoding="utf-8",
        )

    def test_template(self):
        data = build.build(self.bank, self.output)
        self.assertEqual((self.course / ".gitignore").read_text(), "*\n")
        self.assertEqual(len(data["questions"]), 18)
        self.assertEqual(len(data["categories"]), 3)
        self.assertEqual(sum(l["bonus"] for l in data["levels"]), 1)
        self.assertNotIn(
            "__SCRIPT__", (self.output / "board.html").read_text(encoding="utf-8")
        )

    def test_init_file(self):
        bank = self.course / "new" / "Физика.md"
        build.init_course(bank)
        self.assertEqual(list(bank.parent.iterdir()), [bank])
        course, cards = build.load_course(bank)
        self.assertEqual(course["title"], "Физика")
        self.assertEqual(len(cards), 2)
        self.assertEqual(course["goal"], 300)
        with self.assertRaises(ValueError):
            build.init_course(bank)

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
        with self.assertRaises(ValueError):
            build.init_course(build.ROOT / "temp-course")

    def test_no_overwrite(self):
        with self.assertRaises(ValueError):
            build.init_course(self.course)
        # Exercise the full demo in catalog and validation tests.
        self.bank.write_text(
            (build.ROOT / "example/quiz/questions.md")
            .read_text(encoding="utf-8")
            .replace("# Квиз", "# My course"),
            encoding="utf-8",
        )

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
        self.assertEqual(data[0]["levels"], [dict(points=100, seconds=30, bonus=2)])

    def test_validation(self):
        good = self.bank.read_text(encoding="utf-8")
        for old, new in [
            ("### 100", "### 0"),
            ("> Африка.", ""),
            ("### 100", "### сто"),
        ]:
            self.bank.write_text(good.replace(old, new), encoding="utf-8")
            with self.assertRaises(ValueError):
                build.readbank(self.bank)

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
        other = self.course.parent / "physics"
        build.init_course(other)
        (other / "questions.md").write_text(
            "# Физика\n## 7. Тема\n### 7.4 · 50 баллов\n"
            "**[7.4.2]** Q\n> **Ответ.** private-only\n",
            encoding="utf-8",
        )
        data = build.build(self.course.parent, self.output)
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
        other = self.course.parent / "second"
        build.init_course(other)
        (other / "questions.md").write_bytes(self.bank.read_bytes())
        with self.assertRaisesRegex(ValueError, "Повтор названия"):
            build.build(self.course.parent, self.output)
        self.assertFalse(self.output.exists())

    def test_placement(self):
        data = build.build(self.course, self.output)
        ids = [qid for g in data["groups"] for qid in g["ids"]]
        self.assertNotIn(None, ids)
        self.assertCountEqual(ids, data["questions"])
        self.assertEqual(sum(len(g.get("bonus", [])) for g in data["groups"]), 1)
        for g in data["groups"]:
            if g.get("bonus"):
                self.assertIn(g["bonus"][0], range(len(g["ids"])))
                self.assertEqual(data["levels"][g["l"]]["points"], 200)

    def test_empty_catalog(self):
        folder = self.course / "empty"
        folder.mkdir()
        with self.assertRaisesRegex(ValueError, "Нет курсов"):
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
        cats, prices, cards = build.readbank(self.bank)
        self.assertEqual(cats, {1: "А", 2: "Б"})
        self.assertEqual(prices, {1: 100, 2: 200})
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

    def test_private_image_path(self):
        with self.assertRaisesRegex(ValueError, "папке курса"):
            build.illustration(self.bank, "![Схема](../outside.png)")

    def test_read_only_phone(self):
        from serve import Relay

        relay = Relay()
        view = dict(version="v1", game=2, slot="1:3", bonus=False)
        board = dict(view, players=[{"name": "Анна", "score": 100}], active=0, key="a")
        self.assertEqual(relay.exchange("board", board), {})
        for action in ("select", "correct", "pause", "closeCard"):
            self.assertEqual(
                relay.exchange("phone", {"key": "a", "action": action}), view
            )
            self.assertEqual(relay.exchange("board", board), {})
        relay.updated -= 5
        self.assertEqual(relay.exchange("phone", {}), {})


class CliTests(unittest.TestCase):
    def test_saved_folder_and_updates(self):
        with tempfile.TemporaryDirectory() as directory:
            root = Path(directory)
            project = root / "project"
            project.mkdir()
            for file in ("quiz", "build.py"):
                shutil.copy(build.ROOT / file, project)
            for folder in ("src", "example"):
                shutil.copytree(build.ROOT / folder, project / folder)

            def run(*args, ok=True):
                result = subprocess.run(
                    [sys.executable, str(project / "quiz"), *args],
                    cwd=root,
                    capture_output=True,
                    text=True,
                )
                self.assertEqual(result.returncode == 0, ok, result.stderr)

            courses = root / "Мои курсы"
            run("new", "Физика", str(courses))
            run("new", "Физика", ok=False)
            run("--new", "Алгебра")
            run("demo")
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
            self.assertIn("Алгебра", good)
            run("build", str(bank))
            one = courses / "output" / "Физика" / "board.html"
            self.assertNotIn("Алгебра", one.read_text(encoding="utf-8"))
            self.assertEqual(board.read_text(encoding="utf-8"), good)
            run(str(courses))
            bank.write_text("# Не готово", encoding="utf-8")
            run(ok=False)
            self.assertEqual(board.read_text(encoding="utf-8"), good)
