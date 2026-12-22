"""Phone-sized PDF, stable question links and a category index."""

from reportlab.pdfgen import canvas
from reportlab.pdfbase import pdfmetrics as fm
from reportlab.pdfbase.ttfonts import TTFont
from reportlab.lib.colors import HexColor as C
from pathlib import Path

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
    for w in t.replace(chr(96), "").replace("⊙", "[×]").split():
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


def create_pdf(filename, cats, prices, cards, title):
    fonts()
    path = filename.with_suffix(".building")
    c = canvas.Canvas(str(path), pagesize=(W, H), pageCompression=1)
    c.setTitle(title + " · Ответы ведущего")
    c.setAuthor("Exam Quiz")

    def box(x, y, w, h, col, r=0):
        c.setFillColor(C(col))
        c.roundRect(x, H - y - h, w, h, r, fill=1, stroke=0)

    def text(x, y, t, size=16, font="R", col=ink, center=False):
        c.setFillColor(C(col))
        c.setFont(font, size)
        (c.drawCentredString if center else c.drawString)(x, H - y, str(t))

    def link(id, x, y, w, h):
        c.linkRect("", id, (x, H - y - h, x + w, H - y), relative=0, thickness=0)

    def page(key):
        c.bookmarkPage(key)
        box(0, 0, W, H, bg)

    def button(x, y, w, h, key, label, sz, color=navy, fg="#ffffff"):
        box(x, y, w, h, color, 9)
        text(x + w / 2, y + h / 2 + sz * 0.32, label, sz, "B", fg, True)
        link(key, x, y, w, h)

    def finish():
        c.showPage()

    home = "index0"
    for offset in range(0, len(cats), 8):
        idx = offset // 8
        page("index" + str(idx))
        if not idx:
            c.addOutlineEntry("Все категории", home, level=0)
        box(0, 0, W, 158, navy)
        text(22, 37, lines(title, "B", 15, 338)[0], 15, "B", lime)
        text(22, 86, "Ответы ведущего", 32, "B", "#ffffff")
        text(22, 122, "Выберите категорию, затем код с экрана.", 16, "R", "#ccd4ea")
        for i, (k, name) in enumerate(list(cats.items())[offset : offset + 8]):
            y = 178 + 60 * i
            box(16, y, 358, 52, "#ffffff", 12)
            box(25, y + 8, 36, 36, navy, 9)
            text(43, y + 32, k, 17, "B", lime, True)
            parts = lines(name, "B", 16, 277)
            for j, part in enumerate(parts[:2]):
                text(74, y + 32 - (len(parts[:2]) - 1) * 9 + j * 18, part, 16, "B")
            text(349, y + 32, "›", 21, "B", muted)
            link("cat" + str(k), 16, y, 358, 52)
        if offset:
            button(16, 670, 164, 44, "index" + str(idx - 1), "Назад", 15)
        if offset + 8 < len(cats):
            button(198, 670, 172, 44, "index" + str(idx + 1), "Ещё категории", 15)
        if len(cats) <= 7:
            sample = next(iter(cards))
            text(21, 609, f"Например, для кода {sample} выберите", 16, "R", muted)
            text(
                21,
                633,
                f"""категорию {cards[sample]['c']} и нажмите {sample}.""",
                16,
                "R",
                muted,
            )
            text(
                21, 696, f"{len(cards)} вопросов   /   Ответы и материалы", 15, "B", ink
            )
        finish()
    destinations = {}
    for k, name in cats.items():
        groups = []
        for i, (l, price) in enumerate(prices.items()):
            ids = [v["id"] for v in cards.values() if v["c"] == k and v["l"] == l]
            for chunk in range(0, len(ids), 12):
                groups.append((i, price, ids[chunk : chunk + 12]))
        for pageidx in range(0, len(groups), 3):
            key = "cat" + str(k) + (("_" + str(pageidx)) if pageidx else "")
            page(key)
            if not pageidx:
                c.addOutlineEntry(str(k) + ". " + name, key, level=0)
            text(18, 30, "‹  Все категории", 16, "B", muted)
            link(home, 10, 0, 200, 47)
            for i, s in enumerate(lines(str(k) + ". " + name, "B", 21, 354)[:2]):
                text(18, 65 + 24 * i, s, 21, "B")
            y = 105
            for i, price, ids in groups[pageidx : pageidx + 3]:
                col = i % len(pale)
                text(18, y + 14, str(price) + " б.", 16, "B", dark[col])
                for j, id in enumerate(ids):
                    destinations[id] = key
                    button(
                        17 + (j % 4) * 90,
                        y + 27 + int(j / 4) * 49,
                        84,
                        43,
                        "q" + id,
                        id,
                        17,
                        pale[col],
                        dark[col],
                    )
                y += 186
            if pageidx:
                button(
                    17,
                    674,
                    165,
                    45,
                    "cat" + str(k) + ("_" + str(pageidx - 3) if pageidx > 3 else ""),
                    "Назад",
                    16,
                )
            if pageidx + 3 < len(groups):
                button(
                    193,
                    674,
                    180,
                    45,
                    "cat" + str(k) + "_" + str(pageidx + 3),
                    "Ещё номера",
                    16,
                )
            if len(groups) <= 3:
                button(17, 674, 355, 45, home, "Все категории", 16)
            finish()
    for id, d in cards.items():
        page("q" + id)
        k = d["c"]
        i = list(prices).index(d["l"]) % len(pale)
        box(0, 0, W, 87, navy)
        text(19, 49, id, 32, "B", lime)
        text(270, 43, str(prices[d["l"]]) + " б.", 16, "B", "#ffffff")
        text(19, 72, cats[k][:42], 14, "R", "#dce3f5")
        link(destinations[id], 0, 0, W, 87)
        for size in range(22, 10, -1):
            qs = lines(d["q"], "B", size, 348)
            ans = lines(d["a"], "R", size, 321)
            src = lines(d["s"], "R", 13, 348)
            if len(qs) * size * 1.2 + len(ans) * size * 1.25 + len(src) * 16 < 472:
                break
        y = 107
        for t in qs:
            text(21, y + size, t, size, "B")
            y += size * 1.2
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
        button(199, 674, 175, 48, home, "Все категории", 16)
        finish()
    c.save()
    path.replace(filename)
