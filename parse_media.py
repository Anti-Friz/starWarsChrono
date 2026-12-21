import json
import re
from pathlib import Path

source = Path(r"C:\Users\Yaroslav\AppData\Local\Temp\chronology.json")
root = Path(__file__).resolve().parent

with source.open("r", encoding="utf-8") as handle:
    wiki = json.load(handle)["parse"]["wikitext"]["*"]

era = None
in_table = False
current = None
current_lines = None
items = []

mapping = {
    "film": "Фільми",
    "novel": "Романи",
    "comic": "Комікси",
    "videogame": "Відеоігри",
    "promotional": "Рекламні матеріали",
    "tv": "Телебачення",
    "short": "Розповіді / Е-книги",
    "gamebook": "Книги-ігри",
    "adventure": "Пригоди / RPG",
    "unpublished": "Нереалізовані",
}


def clean(value):
    value = re.sub(r"<[^>]+>", "", value)
    value = re.sub(r"<ref[^>]*>.*?</ref>", "", value)
    value = re.sub(r"<ref[^>/]*/>", "", value)
    value = re.sub(r"<ref[^>]*>.*$", "", value)
    value = re.sub(r"\{\{[^{}]*\}\}", "", value)
    value = re.sub(r"<[^>]+>", "", value)
    value = re.sub(
        r"\[\[([^]|]+)\|([^]]+)\]\]",
        lambda match: match.group(2),
        value,
    )
    value = re.sub(r"\[\[([^]]+)\]\]", r"\1", value)
    value = value.replace("'''", "")
    value = value.replace("«", "").replace("»", "")
    value = re.sub(r"\[[a-z]+://[^ ]+ [^]]+\]", "", value)
    value = re.sub(r"<small>.*$", "", value)
    value = re.split(r"\n\s*\*", value)[0]
    return value.strip()


def parse_row(line):
    return parse_row_block([line])


def parse_row_block(lines):
    block = "\n".join(lines)
    year_match = re.search(r"\[\[\s*(\d{1,6}(?:[^\]]*?)?)\s*\]\]", block)
    year = year_match.group(1) if year_match else ""

    title = ""
    author = ""

    # The title link is the first wiki link after the year cell.
    links = re.findall(r"\[\[([^]|]+(?:\|[^]]+)?)\]\]", block)
    for link in links:
        label = link.split("|", 1)[1] if "|" in link else link
        if re.match(r"^\d{1,6}(?:\s|$)", label):
            continue
        if not title:
            title = clean(label)
            continue

    # Author rows are separate table cells beginning with ||.
    author_match = re.findall(r"\|\|\s*(?:''')?\s*\[\[([^]|]+(?:\|[^]]+)?)\]\]", block)
    if author_match:
        raw_author = author_match[-1]
        author = clean(raw_author.split("|", 1)[1] if "|" in raw_author else raw_author)

    return year, title, author


for line in wiki.splitlines():
    if re.match(r"^==[^=]", line):
        links = re.findall(r"\[\[([^]|]+)(?:\|[^]]*)?\]\]", line)
        if links:
            era = links[-1].replace(" (епоха)", "")
        if current is not None and current_lines:
            year, title, author = parse_row_block(current_lines)
            if year and title:
                cls = current["type"].split()[0] if current["type"] else "other"
                number_match = re.search(r"(\d{1,6})", year)
                number = int(number_match.group(1)) if number_match else 999999
                items.append({
                    "era": current["era"], "year": clean(year), "title": title,
                    "author": author, "typeKey": cls,
                    "typeName": mapping.get(cls, cls),
                    "sort": -number if "ДБЯ" in year else number,
                })
        current = None
        current_lines = None
        continue

    row = re.match(r'^\|-', line)
    if row:
        if current is not None and current_lines:
            year, title, author = parse_row_block(current_lines)
            if year and title:
                cls = current["type"].split()[0] if current["type"] else "other"
                number_match = re.search(r"(\d{1,6})", year)
                number = int(number_match.group(1)) if number_match else 999999
                items.append({
                    "era": current["era"], "year": clean(year), "title": title,
                    "author": author, "typeKey": cls,
                    "typeName": mapping.get(cls, cls),
                    "sort": -number if "ДБЯ" in year else number,
                })
        class_match = re.search(r'class="([^"]*)"', line)
        current = {
            "era": era or "Інше",
            "type": class_match.group(1) if class_match else "",
        }
        current_lines = []
        continue

    if current is not None and line.startswith("|"):
        current_lines.append(line)

if current is not None and current_lines:
    year, title, author = parse_row_block(current_lines)
    if year and title:
        cls = current["type"].split()[0] if current["type"] else "other"
        number_match = re.search(r"(\d{1,6})", year)
        number = int(number_match.group(1)) if number_match else 999999
        items.append({
            "era": current["era"], "year": clean(year), "title": title,
            "author": author, "typeKey": cls,
            "typeName": mapping.get(cls, cls),
            "sort": -number if "ДБЯ" in year else number,
        })

with (root / "media.json").open("w", encoding="utf-8") as handle:
    json.dump(items, handle, ensure_ascii=False, indent=2)

print(f"Parsed {len(items)} media entries")
