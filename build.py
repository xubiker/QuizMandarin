"""Build the two offline views. Python 3.9+, no network calls."""

from pathlib import Path
import argparse, re, json, html, sys, hashlib, shutil, tempfile

ROOT = Path(__file__).resolve().parent
src = ROOT / "src"


def readbank(path):
    text = path.read_text(encoding="utf-8-sig")
    cats = {}
    prices = {}
    cards = {}
    current = level = None
    prev = None
    for line_no, line in enumerate(text.splitlines(), 1):
        line = line.strip()

        def err(t):
            raise ValueError(f"{path.name}, строка {line_no}. {t}")

        if line.startswith("## "):
            current = level = prev = None
            m = re.fullmatch(r"## (\d+)\.\s+(.+)", line)
            if m:
                current = int(m[1])
                if current in cats:
                    err("Повтор категории")
                cats[current] = m[2]
        elif line.startswith("### "):
            m = re.fullmatch(r"### (\d+)\.(\d+)\s*·\s*(\d+)\s+балл\w*", line)
            if not m or current != int(m[1]):
                err("Ожидается заголовок уровня вида ### 1.1 · 100 баллов")
            level = int(m[2])
            v = int(m[3])
            prev = None
            if not 1 <= v <= 999999 or prices.setdefault(level, v) != v:
                err("Цена уровня должна быть одинаковой во всех категориях")
        elif line.startswith("**["):
            m = re.fullmatch(r"\*\*\[(\d+)\.(\d+)\.(\d+)\]\*\*\s+(.+)", line)
            if not m or (current, level) != (int(m[1]), int(m[2])):
                err("Проверьте номер вопроса и его раздел")
            prev = ".".join(map(str, [current, level, int(m[3])]))
            if prev in cards:
                err("Повтор кода " + prev)
            cards[prev] = dict(id=prev, c=current, l=level, q=m[4], a="", s="")
        elif line.startswith("> **Ответ.**"):
            if prev is None or cards[prev]["a"]:
                err("Лишний ответ")
            cards[prev]["a"] = line[len("> **Ответ.**") :].strip()
        elif prev and line.startswith("> *") and line.endswith("*"):
            cards[prev]["s"] = line[3:-1].strip()
    if any(n <= 0 for n in (*cats, *prices)) or any(
        int(q.split(".")[-1]) <= 0 for q in cards
    ):
        raise ValueError("Нумерация начинается с 1")
    if not cards or not prices or not cats:
        raise ValueError("Банк пуст")
    for cid, v in cards.items():
        if not v["a"]:
            raise ValueError("Нет ответа на " + cid)
    for k in cats:
        if not any(v["c"] == k for v in cards.values()):
            raise ValueError(f"Нет вопросов в категории {k}")
    if len(set(prices.values())) != len(prices):
        raise ValueError("Для каждого уровня нужна своя стоимость")
    return cats, dict(sorted(prices.items())), cards


def phone_html(cats, prices, cards, title):
    e = html.escape
    out = [
        '<!doctype html><html lang="ru"><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Ведущий</title><style>body{font:18px/1.38 system-ui;margin:0 auto;padding:12px 16px 60vh;max-width:620px;background:#121626;color:#f4f5fd}header{position:sticky;top:0;background:#121626;padding:12px 0}input{padding:12px;border-radius:9px;font:inherit;border:0;box-sizing:border-box;width:100%}details{border-bottom:1px solid #384259;padding:13px 0;scroll-margin-top:110px}summary{cursor:pointer}b{color:#baf77a}small{color:#acbddc}p{padding:12px;color:#bcf4df;background:#1c373b;border-radius:9px}a{color:#acccff}section[hidden],details[hidden]{display:none}</style><header><b>'
        + e(title)
        + '</b> · Ведущий<input type="search" id="search" placeholder="Код 3.2.7 или 327, текст вопроса"></header>'
    ]
    for k, name in cats.items():
        out.append(f"<section><h3>{k}. {e(name)}</h3>")
        for id, d in cards.items():
            if d["c"] == k:
                out.append(
                    f'<details data-key="{id}"><summary><b>{id}</b> · {prices[d["l"]]}<br>{e(d["q"])}</summary><p>{e(d["a"])}</p><small>{e(d["s"])}</small></details>'
                )
        out.append("</section>")
    out.append(
        """<script>
const s=document.querySelector('input');s.oninput=()=>{
 let t=s.value.trim().toLowerCase().replaceAll(',','.');
 let rows=Array.from(document.querySelectorAll('details'));
 let exact=rows.some(r=>r.dataset.key===t);
 rows.forEach(r=>{let key=r.dataset.key;r.hidden=exact?key!==t:!(key.replaceAll('.','').startsWith(t)||r.textContent.toLowerCase().includes(t));r.open=false});
 document.querySelectorAll('section').forEach(g=>g.hidden=!g.querySelector('details:not([hidden])'));
 let found=rows.filter(r=>!r.hidden);if(found.length===1)found[0].open=true;scrollTo(0,0)
};s.onfocus=()=>s.select();</script></html>"""
    )
    return "".join(out)


def build(bank, folder, settings=None, pdf=False):
    bank, folder = Path(bank).resolve(), Path(folder).resolve()
    # The repository must never become an output directory for a real course.
    if folder.is_relative_to(ROOT):
        if (
            bank != ROOT / "example/questions.md"
            or folder != ROOT / "demo"
            or (settings and Path(settings).resolve() != ROOT / "example/settings.json")
        ):
            raise ValueError("Собирайте курсы за пределами репозитория.")
    config_path = Path(settings) if settings else bank.parent / "settings.json"
    config = (
        json.loads(config_path.read_text(encoding="utf-8-sig"))
        if settings or config_path.exists()
        else {}
    )
    if not isinstance(config, dict) or not isinstance(config.get("levels", {}), dict):
        raise ValueError("Проверьте формат settings.json")
    heading = re.search(r"^# (.+)$", bank.read_text(encoding="utf-8-sig"), re.M)
    title = config.get("title", heading[1].strip() if heading else bank.stem)
    if not isinstance(title, str) or not title.strip():
        raise ValueError("Нужно название курса")
    goal = config.get("goal", 600)
    if type(goal) != int or not 1 <= goal <= 999999999:
        raise ValueError("Проверьте goal")
    cats, prices, cards = readbank(bank)
    levels = []
    groups = []
    for l, v in prices.items():
        opt = config.get("levels", {}).get(str(l), {})
        if not isinstance(opt, dict):
            raise ValueError(f"Проверьте уровень {l}")
        secs = opt.get("seconds", 90 if l == max(prices) else 60)
        bonus = opt.get("bonus", 0)
        if (
            type(secs) != int
            or not 1 <= secs <= 3600
            or type(bonus) != int
            or not 0 <= bonus <= 100
        ):
            raise ValueError("Проверьте seconds и bonus")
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
        year=str(config.get("year", "")),
        goal=goal,
        levels=levels,
        groups=groups,
        categories=list(cats.values()),
        questions={id: d["q"] for id, d in cards.items()},
    )

    public["version"] = hashlib.sha256(
        json.dumps(public, sort_keys=True).encode()
    ).hexdigest()[:16]
    data = json.dumps(public, ensure_ascii=False, separators=(",", ":")).replace(
        "<", r"\u003c"
    )
    board = (
        (src / "board.html")
        .read_text(encoding="utf-8")
        .replace("__SCRIPT__", (src / "app.js").read_text(encoding="utf-8"))
        .replace("__BANK__", data)
    )
    folder.mkdir(exist_ok=True, parents=True)
    title = (public["title"] + " " + public["year"]).strip()
    with tempfile.TemporaryDirectory(dir=folder) as tmp:
        stage = Path(tmp)
        (stage / "Табло.html").write_text(board, encoding="utf-8")
        (stage / "Ведущий.html").write_text(
            phone_html(cats, prices, cards, title), encoding="utf-8"
        )
        if pdf:
            from src.mobile import create_pdf

            create_pdf(stage / "Ведущий.pdf", cats, prices, cards, title)
        elif (folder / "Ведущий.pdf").exists():
            old = folder / "Ведущий.pdf"
            archived = folder / (
                "Ведущий-прошлый-" + str(old.stat().st_mtime_ns) + ".pdf"
            )
            if archived.exists():
                raise ValueError("Перенесите прежний PDF в архив перед сборкой")
            old.rename(archived)
            print("Прошлый PDF перенесён в", archived)
        for item in stage.iterdir():
            item.replace(folder / item.name)
    print(
        f'Готово. Вопросов {len(cards)}, бонусов {sum(l["bonus"] for l in levels)}. Папка {folder}'
    )
    return public


def init_course(directory):
    directory = directory.resolve()
    if directory.is_relative_to(ROOT):
        raise ValueError("Создайте папку курса за пределами репозитория.")
    if directory.exists():
        raise ValueError(
            "Такая папка уже есть. Выберите новое имя или запустите сборку без --init."
        )
    directory.mkdir(parents=True, mode=0o700)
    for name in ("questions.md", "settings.json"):
        shutil.copyfile(ROOT / "example" / name, directory / name)
    (directory / ".gitignore").write_text("*\\n", encoding="utf-8")


def main():
    cli = argparse.ArgumentParser(
        description="Сборка автономной викторины и справочника ведущего"
    )
    cli.add_argument(
        "course",
        nargs="?",
        type=Path,
        help="Папка курса или файл Markdown. Без аргументов собирается демо.",
    )
    cli.add_argument(
        "--init", action="store_true", help="Создать новый курс по шаблону"
    )
    cli.add_argument("--output", type=Path, help="Папка для готовых файлов")
    cli.add_argument("--settings", type=Path, help="Настройки JSON")
    cli.add_argument(
        "--pdf", action="store_true", help="Также создать PDF для телефона (ReportLab)"
    )
    args = cli.parse_args()
    try:
        if args.init:
            if not args.course:
                cli.error("После --init укажите новую папку курса")
            init_course(args.course)
        source = args.course or ROOT / "example"
        bank = source / "questions.md" if source.is_dir() else source
        output = args.output or (
            bank.parent / "output" if args.course else ROOT / "demo"
        )
        build(bank, output, args.settings, args.pdf)
    except ImportError as e:
        cli.error(f"Для PDF установите зависимости из requirements-pdf.txt. {e}")
    except (ValueError, OSError, RuntimeError) as e:
        cli.error(str(e))


if __name__ == "__main__":
    main()
