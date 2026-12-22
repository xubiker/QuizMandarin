"""Build the two offline views. Python 3.9+, no network calls."""

from pathlib import Path
import base64, io
import argparse, re, json, hashlib, random, tempfile

ROOT = Path(__file__).resolve().parent
src = ROOT / "src"


def illustration(path, line):
    if line.startswith("$$") and line.endswith("$$"):
        from matplotlib.mathtext import math_to_image

        target = io.BytesIO()
        math_to_image("$" + line[2:-2] + "$", target, dpi=260, format="png")
        data, alt, mime = target.getvalue(), line[2:-2], "png"
    else:
        match = re.fullmatch(r"!\[([^\]]*)\]\((.+)\)", line)
        if not match:
            raise ValueError("Пример рисунка — ![Схема](images/net.png)")
        alt, name = match.groups()
        file = (path.parent / name).resolve()
        if not file.is_relative_to(path.parent.resolve()):
            raise ValueError("Рисунок должен находиться в папке курса")
        data = file.read_bytes()
        if data.startswith(b"\x89PNG\r\n\x1a\n"):
            mime = "png"
        elif data.startswith(b"\xff\xd8\xff"):
            mime = "jpeg"
        else:
            raise ValueError("Нужен PNG или JPEG")
    return dict(
        alt=alt, url=f"data:image/{mime};base64," + base64.b64encode(data).decode()
    )


def readbank(path, text=None):
    if text is None:
        text = path.read_text(encoding="utf-8-sig")
    cats = {}
    prices = {}
    cards = {}
    current = level = None
    prev = question_line = None
    lines = text.splitlines()
    values = sorted(
        {
            int(m[1])
            for line in lines
            if (m := re.fullmatch(r"### (\d+)(?: +балл\w*)?", line.strip()))
        }
    )
    auto_levels = {price: i for i, price in enumerate(values, 1)}
    counts = {}
    for line_no, line in enumerate(lines, 1):
        line = line.strip()

        def err(t):
            raise ValueError(f"Строка {line_no}. {t}")

        if prev and not cards[prev]["a"] and line.startswith(("#", "- ", "**[")):
            raise ValueError(
                f"Строка {question_line}. Добавьте ответ через > после вопроса"
            )
        if line.startswith("## "):
            level = prev = None
            m = re.fullmatch(r"## (?:(\d+)\.\s+)?(.+)", line)
            current = int(m[1]) if m[1] else len(cats) + 1
            if current in cats:
                err("Повтор категории")
            cats[current] = m[2]
        elif line.startswith("### "):
            m = re.fullmatch(r"### (?:(\d+)\.(\d+)\s*·\s*)?(\d+)(?: +балл\w*)?", line)
            if not m or current is None or (m[1] and current != int(m[1])):
                err("Укажите тему и стоимость, например ### 100")
            v = int(m[3])
            level = int(m[2]) if m[2] else auto_levels[v]
            prev = None
            if not 1 <= v <= 999999 or prices.setdefault(level, v) != v:
                err("Цена уровня должна быть одинаковой во всех категориях")
        elif line.startswith(("- ", "**[")):
            if level is None:
                err("Перед вопросом укажите тему и стоимость")
            key = (current, level)
            if line.startswith("- "):
                number = counts.get(key, 0) + 1
                question = line[2:].strip()
            else:
                m = re.fullmatch(r"\*\*\[(\d+)\.(\d+)\.(\d+)\]\*\*\s+(.+)", line)
                if not m or key != (int(m[1]), int(m[2])):
                    err("Проверьте номер вопроса и его раздел")
                number, question = int(m[3]), m[4]
            counts[key] = max(number, counts.get(key, 0))
            prev = f"{current}.{level}.{number}"
            if prev in cards:
                err("Повтор кода " + prev)
            question_line = line_no
            cards[prev] = dict(id=prev, c=current, l=level, q=question, a="", s="")
        elif line.startswith(("![", "$$")):
            if prev is None or "image" in cards[prev] or cards[prev]["a"]:
                err("Один рисунок или формула между вопросом и ответом")
            cards[prev]["image"] = illustration(path, line)
        elif line.startswith(">"):
            if prev is None:
                err("Перед ответом нужен вопрос")
            value = line[1:].strip()
            if not cards[prev]["a"]:
                answer = value.removeprefix("**Ответ.**").strip()
                if not answer or (
                    value.startswith("*")
                    and value.endswith("*")
                    and not value.startswith("**")
                ):
                    err("Нет ответа на " + prev)
                cards[prev]["a"] = answer
            elif value.startswith("*") and value.endswith("*") and not cards[prev]["s"]:
                cards[prev]["s"] = value[1:-1].strip()
            else:
                err("Лишняя строка после ответа")
    if any(n <= 0 for n in (*cats, *prices)) or any(
        int(q.split(".")[-1]) <= 0 for q in cards
    ):
        raise ValueError("Нумерация начинается с 1")
    if not cards or not prices or not cats:
        raise ValueError("Банк пуст")
    if prev and not cards[prev]["a"]:
        raise ValueError(
            f"Строка {question_line}. Добавьте ответ через > после вопроса"
        )
    for k in cats:
        if not any(v["c"] == k for v in cards.values()):
            raise ValueError(f"Нет вопросов в категории {k}")
    if len(set(prices.values())) != len(prices):
        raise ValueError("Для каждого уровня нужна своя стоимость")
    return cats, dict(sorted(prices.items())), cards


def load_course(bank):
    text = bank.read_text(encoding="utf-8-sig")
    raw = text
    config, timers = {}, {}
    if text.startswith("---\n"):
        header, end, text = text[4:].partition("\n---\n")
        if not end:
            raise ValueError("Закройте настройки строкой ---")
        for number, line in enumerate(header.splitlines(), 2):
            if not line.strip():
                continue
            key, sep, value = line.partition(":")
            key, value = key.strip().lower(), value.strip()
            if not sep or not value or key in config:
                raise ValueError(f"Строка {number}. Проверьте настройку «{line}»")
            if key.isdecimal():
                match = re.fullmatch(
                    r"(\d+)\s*[сc](?:,\s*(\d+)\s*бонус(?:а|ов)?)?", value
                )
                if not match or int(key) in timers:
                    raise ValueError(
                        f"Строка {number}. Пример настройки — 100: 60 с, 1 бонус"
                    )
                timers[int(key)] = (int(match[1]), int(match[2] or 0))
            elif key in ("название", "год", "порог", "оформление"):
                config[key] = value
            else:
                raise ValueError(f"Строка {number}. Неизвестная настройка «{key}»")
    heading = re.search(r"^# (.+)$", text, re.M)
    title = config.get("название", heading[1].strip() if heading else bank.stem)
    if not isinstance(title, str) or not title.strip():
        raise ValueError("Нужно название курса")
    goal = config.get("порог", "600")
    if not goal.isdecimal() or not 1 <= int(goal) <= 999999999:
        raise ValueError("Порог должен быть целым числом от 1 до 999999999")
    goal = int(goal)
    cats, prices, cards = readbank(bank, raw)
    if config.get("оформление", "обычное") not in ("обычное", "зимнее"):
        raise ValueError("Оформление — обычное или зимнее")
    titles, subtitles = [], []
    for name in cats.values():
        title_part, _, subtitle = name.partition(" | ")
        titles.append(title_part)
        subtitles.append(subtitle)
    levels = []
    groups = []
    if timers.keys() - set(prices.values()):
        raise ValueError("В настройках указана стоимость, которой нет в вопросах")
    for l, v in prices.items():
        secs, bonus = timers.get(v, (90 if l == max(prices) else 60, 0))
        if not 1 <= secs <= 3600 or not 0 <= bonus <= 100:
            raise ValueError("Проверьте время и число бонусов")
        levels.append(dict(points=v, seconds=secs, bonus=bonus))
    for k_index, k in enumerate(cats):
        for l_index, l in enumerate(prices):
            groups.append(
                dict(
                    k=k_index,
                    l=l_index,
                    ids=[
                        id
                        for id, item in cards.items()
                        if (item["c"], item["l"]) == (k, l)
                    ],
                )
            )
    if any(
        not any(g["ids"] and g["l"] == i for g in groups) for i in range(len(levels))
    ):
        raise ValueError("Пустой уровень")
    public = dict(
        title=title.strip(),
        year=str(config.get("год", "")),
        goal=goal,
        levels=levels,
        groups=groups,
        categories=titles,
        subtitles=subtitles,
        festive=False,
        images={id: d["image"] for id, d in cards.items() if "image" in d},
        numbers=list(cats),
        questions={id: d["q"] for id, d in cards.items()},
    )

    public["version"] = hashlib.sha256(
        json.dumps(public, sort_keys=True).encode()
    ).hexdigest()[:16]
    # Changing the decoration must not reshuffle the deck or reset saved games.
    public["festive"] = config.get("оформление") == "зимнее"
    # The first deal also goes into the static PDF. Both HTML views can redeal.
    rng = random.Random(public["version"])
    for i, level in enumerate(levels):
        pool = [g for g in groups if g["l"] == i and g["ids"]]
        slots = [(g, pos) for g in pool for pos in range(len(g["ids"]))]
        rng.shuffle(slots)
        for j in range(level["bonus"]):
            g, pos = slots[j % len(slots)]
            g.setdefault("bonus", []).append(pos)
    for group in groups:
        rng.shuffle(group["ids"])
    return public, cards


def render(template, script, banks):
    logo = (src / "logo.svg").read_text(encoding="utf-8")
    icon = base64.b64encode(logo.encode()).decode("ascii")
    data = json.dumps(banks, ensure_ascii=False, separators=(",", ":")).replace(
        "<", r"\u003c"
    )
    return (
        (src / template)
        .read_text(encoding="utf-8")
        .replace("__LOGO__", logo)
        .replace("__ICON__", f'<link rel="icon" href="data:image/svg+xml;base64,{icon}">')
        .replace("__SCRIPT__", (src / script).read_text(encoding="utf-8"))
        .replace("__DECK__", (src / "deck.js").read_text(encoding="utf-8"))
        .replace("__LIVE__", (src / "live.js").read_text(encoding="utf-8"))
        .replace("__BANKS__", data)
    )


def build(bank, folder, pdf=False):
    source, folder = Path(bank).resolve(), Path(folder).resolve()
    if source.is_dir():
        files = sorted(
            [
                *source.glob("*/questions.md"),
                *(
                    f
                    for f in source.glob("*.md")
                    if f.is_file()
                    and not f.name.startswith(".")
                    and f.stem.casefold() not in ("readme", "инструкция")
                ),
            ]
        )
        if not files:
            raise ValueError(
                "Нет курсов. Добавьте файл .md или выполните ./quiz new Физика"
            )
        if files == [source / "questions.md"]:
            source = files[0]
    else:
        if source.suffix.lower() != ".md":
            raise ValueError("Укажите файл Markdown (.md) или папку курса")
        files = [source]
    if folder.is_relative_to(ROOT):
        demo = ROOT / "example"
        allowed = {demo / name / "questions.md" for name in ("quiz", "astronomy")}
        if (
            folder != ROOT / "demo"
            or source != demo
            or set(files) != allowed
            or any(p.resolve() != p for p in files)
        ):
            raise ValueError("Собирайте курсы за пределами репозитория.")
    public, private, labels = [], [], set()
    for path in files:
        try:
            course, cards = load_course(path)
        except ValueError as e:
            raise ValueError(f"{path.parent.name}/{path.name} — {e}") from e
        label = (course["title"] + " " + course["year"]).strip()
        if label.casefold() in labels:
            raise ValueError(f"Повтор названия «{label}». Уточните название или год.")
        labels.add(label.casefold())
        public.append(course)
        private.append(dict(course, cards=cards))
        del private[-1]["questions"], private[-1]["images"]
    board = render("board.html", "app.js", public)
    phone = render("phone.html", "phone.js", private)
    folder.mkdir(exist_ok=True, parents=True)
    with tempfile.TemporaryDirectory(dir=folder) as tmp:
        stage = Path(tmp)
        (stage / "board.html").write_text(board, encoding="utf-8")
        (stage / "host.html").write_text(phone, encoding="utf-8")
        if pdf:
            from src.mobile import create_pdf

            create_pdf(stage / "host.pdf", private)
        elif (folder / "host.pdf").exists():
            old = folder / "host.pdf"
            archived = folder / (
                "host-previous-" + str(old.stat().st_mtime_ns) + ".pdf"
            )
            if archived.exists():
                raise ValueError("Перенесите прежний PDF в архив перед сборкой")
            old.rename(archived)
            print("Прошлый PDF перенесён в", archived)
        for item in stage.iterdir():
            item.replace(folder / item.name)
    print(
        f"Курсов {len(public)} · Вопросов {sum(len(c['questions']) for c in public)} · {'HTML + PDF' if pdf else 'HTML'}\n{folder}",
        flush=True,
    )
    return public if source.is_dir() else public[0]


def init_course(directory):
    directory = directory.resolve()
    if directory.is_relative_to(ROOT):
        raise ValueError("Создайте курс за пределами репозитория.")
    if directory.exists():
        raise ValueError("Курс уже существует. Выберите другое имя.")
    if directory.suffix.lower() == ".md":
        bank, title = directory, directory.stem
        bank.parent.mkdir(parents=True, exist_ok=True)
    else:
        directory.mkdir(parents=True, mode=0o700)
        bank, title = directory / "questions.md", directory.name
        (directory / ".gitignore").write_text("*\n", encoding="utf-8")
    with bank.open("x", encoding="utf-8") as stream:
        stream.write(
            f"""---
Порог: 300
100: 60 с
200: 90 с, 1 бонус
---

# {title}

## Первая тема

### 100

- Первый вопрос?
  > Краткий ответ.

### 200

- Второй вопрос?
  > Ответ с пояснением.
  > *Лекция 1, слайд 5*
"""
        )


def main():
    cli = argparse.ArgumentParser(
        description="Сборка автономной викторины и справочника ведущего"
    )
    cli.add_argument(
        "course",
        nargs="?",
        type=Path,
        help="Каталог курсов, один курс или файл Markdown. Без аргументов — демо.",
    )
    cli.add_argument(
        "--init", action="store_true", help="Создать новый курс по шаблону"
    )
    cli.add_argument("--output", type=Path, help="Папка для готовых файлов")
    cli.add_argument(
        "--pdf", action="store_true", help="Также создать PDF для телефона (ReportLab)"
    )
    args = cli.parse_args()
    try:
        if args.init:
            if not args.course:
                cli.error("После --init укажите имя нового файла .md")
            init_course(args.course)
        source = args.course or ROOT / "example"
        parent = source if source.is_dir() else source.parent
        output = args.output or (parent / "output" if args.course else ROOT / "demo")
        build(source, output, pdf=args.pdf)
    except ImportError as e:
        cli.error(f"Для PDF нужен reportlab, для формул — matplotlib. {e}")
    except (ValueError, OSError, RuntimeError) as e:
        cli.error(str(e))


if __name__ == "__main__":
    main()
