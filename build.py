"""Build the two offline views. Python 3.9+, no network calls."""

from pathlib import Path
import base64, io
import re, json, hashlib, random, tempfile

ROOT = Path(__file__).resolve().parent
src = ROOT / "src"


def formulas(texts):
    result = {}
    for text in texts:
        for token in re.findall(r"`[^`]*`|\$\$[^$]+\$\$|\$[^$\n]+\$", text):
            if token.startswith("$") and token not in result:
                result[token] = formula(token)
    return result


def formula(token):
    from matplotlib.font_manager import FontProperties
    from matplotlib.mathtext import MathTextParser
    import numpy as np
    from PIL import Image

    # 24 pt at 300 dpi gives 100 pixels per em, including the baseline offset.
    expression = token.strip("$").strip()
    try:
        if not expression or len(expression) > 512:
            raise ValueError("Укажите от 1 до 512 символов")
        parsed = MathTextParser("agg").parse(
            f"${expression}$", dpi=300, prop=FontProperties(size=24)
        )
    except ValueError as error:
        raise ValueError(f"Проверьте формулу {token} — {error}") from error
    alpha = Image.fromarray(np.asarray(parsed.image))
    image = Image.new("RGBA", alpha.size)
    image.putalpha(alpha)
    target = io.BytesIO()
    image.save(target, format="PNG")
    return dict(
        url="data:image/png;base64," + base64.b64encode(target.getvalue()).decode(),
        width=image.width / 100,
        height=image.height / 100,
        depth=parsed.depth / 100,
    )


def illustration(line):
    match = re.fullmatch(
        r"!\[([^\]]*)\]\(data:image/(png|jpeg);base64,([A-Za-z0-9+/=]+)\)", line
    )
    if not match:
        raise ValueError(
            "Вставьте PNG или JPEG прямо в Markdown через data:image/...;base64"
        )
    alt, mime, encoded = match.groups()
    data = base64.b64decode(encoded, validate=True)
    if not data.startswith(b"\x89PNG\r\n\x1a\n" if mime == "png" else b"\xff\xd8\xff"):
        raise ValueError("Проверьте формат встроенного рисунка")
    return dict(
        alt=alt, url=f"data:image/{mime};base64," + base64.b64encode(data).decode()
    )


def readbank(text, config, offset):
    topics = (
        [v.strip() for v in config["категории"].split(";")]
        if "категории" in config
        else []
    )
    if any(not v for v in topics) or len(set(topics)) != len(topics):
        raise ValueError("Укажите разные категории через точку с запятой")
    cats = dict(enumerate(topics, 1))
    seen = set()
    prices = {}
    cards = {}
    current = None
    prev = question_line = None
    lines = [line.strip() for line in text.splitlines()]
    if "баллы" in config:
        tokens = [v.strip() for v in config["баллы"].split(",")]
        if not all(v.isdecimal() and 1 <= int(v) <= 999999 for v in tokens):
            raise ValueError("Баллы — целые числа от 1 до 999999 через запятую")
        values = sorted(map(int, tokens))
        if len(set(values)) != len(values):
            raise ValueError("Стоимость повторяется")
        prices = dict(enumerate(values, 1))
    else:
        values = sorted(
            {
                int(m[1])
                for line in lines
                if (m := re.fullmatch(r"### (\d+)(?: +балл\w*)?", line))
            }
        )
    auto_levels = {price: i for i, price in enumerate(values, 1)}
    if not any(line.startswith("## ") for line in lines):
        if len(topics) > 1:
            raise ValueError("Добавьте заголовки ## с названиями категорий")
        current = 1
        cats.setdefault(1, "Вопросы")
    if not any(line.startswith("### ") for line in lines) and not prices:
        prices = {1: 100}
    default_level = 1 if len(prices) == 1 else None
    level = default_level
    counts, by_group = {}, {}
    for line_no, line in enumerate(lines, 1 + offset):
        def err(t):
            raise ValueError(f"Строка {line_no}. {t}")

        if prev and not cards[prev]["a"] and line.startswith(("#", "- ", "**[")):
            raise ValueError(
                f"Строка {question_line}. Добавьте ответ через > после вопроса"
            )
        if line.startswith("## "):
            level, prev = default_level, None
            m = re.fullmatch(r"## (?:(\d+)\.\s+)?(.+)", line)
            if topics:
                title = line[3:].strip()
                if title not in topics:
                    err(f"Нет категории «{title}» в настройках")
                current = topics.index(title) + 1
            else:
                current = int(m[1]) if m[1] else len(cats) + 1
                cats[current] = m[2]
            if current in seen:
                err("Повтор категории")
            seen.add(current)
        elif line.startswith("### "):
            m = re.fullmatch(r"### (?:(\d+)\.(\d+)\s*·\s*)?(\d+)(?: +балл\w*)?", line)
            if not m or current is None or (m[1] and current != int(m[1])):
                err("Укажите тему и стоимость, например ### 100")
            v = int(m[3])
            if "баллы" in config and v not in auto_levels:
                err(f"Добавьте {v} в настройку «Баллы»")
            level = int(m[2]) if m[2] else auto_levels[v]
            prev = None
            if not 1 <= v <= 999999 or prices.setdefault(level, v) != v:
                err("Цена уровня должна быть одинаковой во всех категориях")
        elif line.startswith(("- ", "**[")):
            if current is None or level is None:
                err("Проверьте заголовки категории и стоимости перед вопросом")
            key = (current, level)
            if line.startswith("- "):
                number = counts.get(key, 0) + 1
                question = line[2:].strip()
            else:
                m = re.fullmatch(r"\*\*\[(\d+)\.(\d+)\.(\d+)\]\*\*\s+(.+)", line)
                if not m or key != (int(m[1]), int(m[2])):
                    err("Проверьте номер вопроса и его раздел")
                number, question = int(m[3]), m[4]
            if number < 1:
                err("Нумерация начинается с 1")
            counts[key] = max(number, counts.get(key, 0))
            prev = f"{current}.{level}.{number}"
            if prev in cards:
                err("Повтор кода " + prev)
            question_line = line_no
            cards[prev] = dict(q=question, a="", s="")
            by_group.setdefault(key, []).append(prev)
        elif line.startswith("$$"):
            if (
                not prev
                or cards[prev]["a"]
                or len(line) <= 4
                or not line.endswith("$$")
            ):
                err("Запишите блок $$формула$$ одной строкой после вопроса")
            cards[prev]["q"] += " " + line
        elif line.startswith("!["):
            if prev is None or "image" in cards[prev] or cards[prev]["a"]:
                err("Один рисунок между вопросом и ответом")
            cards[prev]["image"] = illustration(line)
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
    if 0 in cats or 0 in prices:
        raise ValueError("Нумерация начинается с 1")
    if not cards:
        raise ValueError("Банк пуст")
    if prev and not cards[prev]["a"]:
        raise ValueError(
            f"Строка {question_line}. Добавьте ответ через > после вопроса"
        )
    for k in cats:
        if not any(topic == k for topic, _ in by_group):
            raise ValueError(f"Нет вопросов в категории {k}")
    if len(set(prices.values())) != len(prices):
        raise ValueError("Для каждого уровня нужна своя стоимость")
    prices = dict(sorted(prices.items()))
    groups = [
        dict(k=i, l=j, ids=by_group.get((k, l), []))
        for i, k in enumerate(cats)
        for j, l in enumerate(prices)
    ]
    return cats, prices, cards, groups, not seen and not topics


def load_course(bank):
    text = bank.read_text(encoding="utf-8-sig")
    config, timers = {}, {}
    offset = 0
    if text.startswith("---\n"):
        header, end, text = text[4:].partition("\n---\n")
        if not end:
            raise ValueError("Закройте настройки строкой ---")
        offset = header.count("\n") + 3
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
            elif key in (
                "название",
                "год",
                "порог",
                "оформление",
                "категории",
                "баллы",
                "шанс бонуса",
            ):
                config[key] = value
            else:
                raise ValueError(f"Строка {number}. Неизвестная настройка «{key}»")
    heading = re.search(r"^# (.+)$", text, re.M)
    title = config.get("название", heading[1].strip() if heading else bank.stem)
    if not title.strip():
        raise ValueError("Нужно название курса")
    goal = config.get("порог", "600")
    if not goal.isdecimal() or not 1 <= int(goal) <= 999999999:
        raise ValueError("Порог должен быть целым числом от 1 до 999999999")
    goal = int(goal)
    # Keep line numbers in diagnostics relative to the original Markdown.
    cats, prices, cards, groups, flat = readbank(text, config, offset)
    if config.get("оформление", "обычное") not in ("обычное", "зимнее"):
        raise ValueError("Оформление — обычное или зимнее")
    titles, subtitles = [], []
    for name in cats.values():
        title_part, _, subtitle = name.partition(" | ")
        titles.append(title_part)
        subtitles.append(subtitle)
    levels = []
    if timers.keys() - set(prices.values()):
        raise ValueError("В настройках указана стоимость, которой нет в вопросах")
    for l, v in prices.items():
        secs, bonus = timers.get(v, (90 if l == max(prices) else 60, 0))
        if not 1 <= secs <= 3600 or not 0 <= bonus <= 100:
            raise ValueError("Проверьте время и число бонусов")
        levels.append(dict(points=v, seconds=secs, bonus=bonus))
    for i, level in enumerate(levels):
        level["questions"] = sum(len(g["ids"]) for g in groups if g["l"] == i)
        if not level["questions"]:
            raise ValueError("Пустой уровень")
    public = dict(
        title=title.strip(),
        year=config.get("год", ""),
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
    # Presentation and draw probability do not change question numbering or saved games.
    chance = re.fullmatch(r"(\d+(?:[.,]\d+)?)\s*%?", config.get("шанс бонуса", "5%"))
    if not chance or not 0 <= (percent := float(chance[1].replace(",", "."))) <= 100:
        raise ValueError("Шанс бонуса — от 0% до 100%, например 5%")
    public["bonusChance"] = percent / 100
    public["festive"] = config.get("оформление") == "зимнее"
    if flat:
        public["flat"] = True
    rng = random.Random(public["version"])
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
        .replace(
            "__ICON__", f'<link rel="icon" href="data:image/svg+xml;base64,{icon}">'
        )
        .replace("__SCRIPT__", (src / script).read_text(encoding="utf-8"))
        .replace("__DECK__", (src / "deck.js").read_text(encoding="utf-8"))
        .replace("__LIVE__", (src / "live.js").read_text(encoding="utf-8"))
        .replace("__BANKS__", data)
    )


def course_files(folder):
    return [
        f
        for f in folder.iterdir()
        if f.is_file()
        and f.suffix.lower() == ".md"
        and not f.name.startswith(".")
        and f.stem.casefold() not in ("readme", "инструкция")
    ]


def build(bank, folder):
    source, folder = Path(bank).resolve(), Path(folder).resolve()
    if source.is_dir():
        files = sorted(course_files(source))
        if not files:
            raise ValueError(
                "В папке нет викторин. Скопируйте simple.md или categories.md из examples."
            )
    else:
        if source.suffix.lower() != ".md":
            raise ValueError("Укажите файл Markdown (.md) или папку курса")
        files = [source]
    if folder.is_relative_to(ROOT):
        demo = ROOT / "examples"
        allowed = {demo / "simple.md", demo / "categories.md"}
        expected = ROOT / "demo"
        if source in allowed:
            expected /= source.stem
        if (
            folder != expected
            or not set(files) <= allowed
            or any(p.resolve() != p for p in files)
        ):
            raise ValueError("Храните личные курсы за пределами проекта.")
    public, private, labels = [], [], set()
    for path in files:
        try:
            course, cards = load_course(path)
            course["math"] = formulas(course["questions"].values())
            answers = formulas(
                card[key] for card in cards.values() for key in ("a", "s")
            )
        except ValueError as e:
            raise ValueError(f"{path.parent.name}/{path.name} — {e}") from e
        label = (course["title"] + " " + course["year"]).strip()
        if label.casefold() in labels:
            raise ValueError(f"Повтор названия «{label}». Уточните название или год.")
        labels.add(label.casefold())
        public.append(course)
        host = {k: v for k, v in course.items() if k not in ("questions", "images")}
        private.append(dict(host, cards=cards, math=course["math"] | answers))
    board = render("board.html", "app.js", public)
    phone = render("phone.html", "phone.js", private)
    folder.mkdir(exist_ok=True, parents=True)
    with tempfile.TemporaryDirectory(dir=folder) as tmp:
        stage = Path(tmp)
        (stage / "board.html").write_text(board, encoding="utf-8")
        (stage / "host.html").write_text(phone, encoding="utf-8")
        for item in stage.iterdir():
            item.replace(folder / item.name)
    print(
        f"Курсов {len(public)} · Вопросов {sum(len(c['questions']) for c in public)} · HTML\n{folder}",
        flush=True,
    )
    for course in public:
        if any(level["bonus"] for level in course["levels"]):
            label = (course["title"] + " " + course["year"]).strip()
            print(
                f'{label} · Шанс бонуса до исчерпания лимита {course["bonusChance"] * 100:g}%'
            )
    return public if source.is_dir() else public[0]
