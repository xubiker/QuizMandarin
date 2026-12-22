import json
from pathlib import Path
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

    def test_template(self):
        data = build.build(self.bank, self.output)
        self.assertEqual(len(data["questions"]), 18)
        self.assertEqual(len(data["categories"]), 3)
        self.assertEqual(sum(l["bonus"] for l in data["levels"]), 1)
        self.assertNotIn(
            "__SCRIPT__", (self.output / "Табло.html").read_text(encoding="utf-8")
        )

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
        board = (self.output / "Табло.html").read_text(encoding="utf-8")
        host = (self.output / "Ведущий.html").read_text(encoding="utf-8")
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

    def test_invalid_settings(self):
        for config in (
            {"goal": 0},
            {"levels": {"1": {"seconds": 0}}},
            {"levels": {"2": {"bonus": -1}}},
        ):
            (self.course / "settings.json").write_text(
                json.dumps(config), encoding="utf-8"
            )
            with self.assertRaises(ValueError):
                build.build(self.bank, self.output)

    def test_validation(self):
        good = self.bank.read_text(encoding="utf-8")
        for old, new in [
            ("**[1.1.2]**", "**[1.1.1]**"),
            ("> **Ответ.** Африка.", ""),
            ("1.1 · 100 баллов", "1.1 · 115 баллов"),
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
        (self.course / "settings.json").unlink()
        data = build.build(self.bank, self.output)
        self.assertEqual([l["points"] for l in data["levels"]], [10, 50])
        self.assertEqual([len(g["ids"]) for g in data["groups"]], [1, 0, 0, 1])
