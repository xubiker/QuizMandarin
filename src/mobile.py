"""Phone-sized PDF, stable question links and a category index."""

from reportlab.pdfgen import canvas
from reportlab.pdfbase import pdfmetrics as fm
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.lib.colors import HexColor as C
from pathlib import Path
import base64, io
from reportlab.lib.utils import ImageReader

W, H = 390, 744
ink = "#172037"
muted = "#566384"
bg = "#F3F5FB"
navy = "#171C2F"
lime = "#c3f77c"
pale = ["#ccf2e9", "#e6dfff", "#ffe8cf", "#daeffe"]
dark = ["#075747", "#473093", "#804000", "#064770"]


def fonts():
    for folder, reg, bold in [
        ("/System/Library/Fonts/Supplemental", "Arial.ttf", "Arial Bold.ttf"),
        ("/usr/share/fonts/truetype/dejavu", "DejaVuSans.ttf", "DejaVuSans-Bold.ttf"),
        ("C:/Windows/Fonts", "arial.ttf", "arialbd.ttf"),
    ]:
        if (Path(folder) / reg).exists():
            for name, file in [("R", reg), ("B", bold)]:
                fm.registerFont(TTFont(name, str(Path(folder) / file)))
            return
    raise RuntimeError("Нужен шрифт Arial или DejaVu Sans")


def lines(t, font, size, width):
    result = []
    row = ""
    for w in t.replace("**", "").replace(chr(96), "").replace("⊙", "[×]").split():
        joined = (row + " " + w).strip()
        if fm.stringWidth(joined, font, size) <= width:
            row = joined
            continue
        if row:
            result.append(row)
        while fm.stringWidth(w, font, size) > width:
            i = 1
            while i < len(w) and fm.stringWidth(w[: i + 1], font, size) <= width:
                i += 1
            result.append(w[:i])
            w = w[i:]
        row = w
    if row:
        result.append(row)
    return result


def create_pdf(filename, courses):
    fonts()
    path = filename.with_suffix(".building")
    c = canvas.Canvas(str(path), pagesize=(W, H), pageCompression=1)
    c.setTitle("Ведущий · QuizMandarin")
    c.setAuthor("QuizMandarin")

    def box(x, y, w, h, col, r=0):
        c.setFillColor(C(col))
        c.roundRect(x, H - y - h, w, h, r, fill=1, stroke=0)

    def text(x, y, t, size=16, font="R", col=ink, center=False):
        c.setFillColor(C(col))
        c.setFont(font, size)
        (c.drawCentredString if center else c.drawString)(x, H - y, str(t))

    def link(id, x, y, w, h):
        c.linkRect(
            "", prefix + id, (x, H - y - h, x + w, H - y), relative=0, thickness=0
        )

    def page(key):
        c.bookmarkPage(prefix + key)
        box(0, 0, W, H, bg)

    def button(x, y, w, h, key, label, sz, color=navy, fg="#ffffff"):
        box(x, y, w, h, color, 9)
        text(x + w / 2, y + h / 2 + sz * 0.32, label, sz, "B", fg, True)
        link(key, x, y, w, h)

    def finish():
        c.showPage()

    prefix = ""
    many = len(courses) > 1
    titles = [(b["title"] + " " + b["year"]).strip() for b in courses]

    def menu(items, name, heading, subtitle, destinations, parent=None):
        for start in range(0, len(items), 8):
            page(name + str(start))
            box(0, 0, W, 153, navy)
            if parent:
                text(20, 34, "‹  Курсы", 16, "B", lime)
                c.linkRect("", parent, (0, H - 52, W, H), thickness=0)
            text(20, 83, lines(heading, "B", 26, 350)[0], 26, "B", "#ffffff")
            text(20, 122, subtitle, 16, "R", "#ccd4ea")
            for j, (number, title) in enumerate(items[start : start + 8]):
                y = 170 + 60 * j
                box(16, y, 358, 52, "#ffffff", 12)
                box(25, y + 8, 36, 36, navy, 9)
                text(43, y + 32, number, 16, "B", lime, True)
                parts = lines(title, "B", 16, 268)[:2]
                for i, part in enumerate(parts):
                    text(74, y + 32 - (len(parts) - 1) * 9 + i * 18, part, 16, "B")
                text(349, y + 32, "›", 21, "B", muted)
                link(destinations[start + j], 16, y, 358, 52)
            if start:
                button(16, 670, 166, 46, name + str(start - 8), "Назад", 16)
            if start + 8 < len(items):
                button(197, 670, 176, 46, name + str(start + 8), "Далее", 16)
            finish()

    if many:
        menu(
            list(enumerate(titles, 1)),
            "courses",
            "Ведущий",
            "Выберите курс",
            [f"{i}/index0" for i in range(len(courses))],
        )
    for index, bank in enumerate(courses):
        prefix = f"{index}/"
        levels, cards = bank["levels"], bank["cards"]
        cats = dict(zip(bank["numbers"], bank["categories"]))
        c.addOutlineEntry(titles[index], prefix + "index0", level=0)
        menu(
            list(cats.items()),
            "index",
            titles[index],
            "Выберите тему",
            [f"cat{k}-0" for k in cats],
            f"courses{index//8*8}" if many else None,
        )
        destinations, level_index, codes = {}, {}, {}
        for row, (k, name) in enumerate(cats.items()):
            home = f"index{row//8*8}"
            chunks = []
            for g in bank["groups"]:
                if g["k"] != row:
                    continue
                for start in range(0, len(g["ids"]), 15):
                    chunks.append((g["l"], start, g["ids"][start : start + 15]))
            for offset in range(0, len(chunks), 3):
                key = f"cat{k}-{offset}"
                page(key)
                if offset == 0:
                    c.addOutlineEntry(str(k) + ". " + name, prefix + key, level=1)
                text(18, 28, "‹  Все темы", 15, "B", muted)
                link(home, 0, 0, W, 42)
                for line, part in enumerate(lines(f"{k}. {name}", "B", 18, 354)[:2]):
                    text(18, 58 + 21 * line, part, 18, "B")
                text(
                    18,
                    101,
                    "Игра 1 — по номеру. Далее — по метке PDF.",
                    14,
                    "R",
                    muted,
                )
                y = 115
                for i, start, ids in chunks[offset : offset + 3]:
                    col = i % len(pale)
                    text(
                        18, y + 14, str(levels[i]["points"]) + " б.", 16, "B", dark[col]
                    )
                    for j, qid in enumerate(ids):
                        code = f"{k}.{i + 1}.{start + j + 1}"
                        x, top = 16 + (j % 5) * 72, y + 21 + (j // 5) * 49
                        box(x, top, 67, 45, pale[col], 8)
                        text(
                            x + 33.5,
                            top + 20,
                            str(start + j + 1),
                            17,
                            "B",
                            dark[col],
                            True,
                        )
                        text(
                            x + 33.5,
                            top + 37,
                            code,
                            12,
                            "R",
                            dark[col],
                            True,
                        )
                        codes[qid] = code
                        destinations[qid] = key
                        level_index[qid] = i
                        link("q" + qid, x, top, 67, 45)
                    y += 181
                if offset:
                    button(16, 674, 170, 46, f"cat{k}-{offset-3}", "Назад", 16)
                if offset + 3 < len(chunks):
                    button(195, 674, 179, 46, f"cat{k}-{offset+3}", "Ещё номера", 16)
                if len(chunks) <= 3:
                    button(16, 674, 358, 46, home, "Все темы", 16)
                finish()
        for id, d in cards.items():
            page("q" + id)
            k = d["c"]
            home = f"index{bank['numbers'].index(k)//8*8}"
            i = level_index[id] % len(pale)
            box(0, 0, W, 87, navy)
            text(19, 49, codes[id], 32, "B", lime)
            text(
                270,
                43,
                str(levels[level_index[id]]["points"]) + " б.",
                16,
                "B",
                "#ffffff",
            )
            text(19, 72, lines(cats[k], "R", 14, 345)[0], 14, "R", "#dce3f5")
            link(destinations[id], 0, 0, W, 87)
            image = None
            extra = 0
            if "image" in d:
                image = ImageReader(
                    io.BytesIO(base64.b64decode(d["image"]["url"].split(",")[1]))
                )
                w, h = image.getSize()
                scale = min(348 / w, 155 / h)
                extra = h * scale + 12
            for size in range(22, 10, -1):
                qs = lines(d["q"], "B", size, 348)
                ans = lines(d["a"], "R", size, 321)
                src = lines(d["s"], "R", 13, 348)
                if (
                    len(qs) * size * 1.2
                    + len(ans) * size * 1.25
                    + len(src) * 16
                    + extra
                    < 472
                ):
                    break
            y = 107
            for t in qs:
                text(21, y + size, t, size, "B")
                y += size * 1.2
            if image:
                y += extra
                c.drawImage(
                    image, (W - w * scale) / 2, H - y, w * scale, h * scale, mask="auto"
                )
            y += 22
            h = 55 + len(ans) * size * 1.25
            box(16, y, 358, h, pale[i], 13)
            text(34, y + 25, "ОТВЕТ", 13, "B", dark[i])
            y += 35
            for t in ans:
                text(34, y + size, t, size, "R")
                y += size * 1.25
            y += 43
            for t in src:
                text(21, y, t, 13, "R", muted)
                y += 16
            if y >= 676:
                raise ValueError(
                    f"Сократите текст карточки {id} для PDF или соберите HTML без --pdf"
                )
            button(16, 674, 174, 48, destinations[id], "‹  К номерам", 16)
            button(199, 674, 175, 48, home, "Все темы", 16)
            finish()
    c.save()
    path.replace(filename)
