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
    value = re.sub(
        r"\[\[([^]|]+)\|([^]]+)\]\]",
        lambda match: match.group(2),
        value,
    )
    value = re.sub(r"\[\[([^]]+)\]\]", r"\1", value)
    value = value.replace("'''", "")
    value = value.replace("«", "").replace("»", "")
    value = re.split(r"\n\s*\*", value)[0]
    return value.strip()


for line in wiki.splitlines():
    if re.match(r"^==[^=]", line):
        links = re.findall(r"\[\[([^]|]+)(?:\|[^]]*)?\]\]", line)
        if links:
            era = links[-1].replace(" (епоха)", "")
        continue

    if line.strip().startswith("{|"):
        in_table = True
        continue
    if line.strip().startswith("|}"):
        in_table = False
        continue
    if not in_table:
        continue

    row = re.match(r'^\|-', line)
    if row:
        class_match = re.search(r'class="([^"]*)"', line)
        current = {
            "era": era or "Інше",
            "type": class_match.group(1) if class_match else "",
        }
        continue

    if current is not None and re.match(r"^\|[^|]", line):
        parts = re.split(r"\|\|", line[1:].strip())
        if len(parts) >= 3:
            year = re.sub(r"<[^>]+>", "", parts[0]).strip()
            title = clean(parts[2])
            author = clean(parts[3]) if len(parts) > 3 else ""
            if title:
                cls = current["type"].split()[0] if current["type"] else "other"
                match = re.search(r"(\d{1,6})", year)
                number = int(match.group(1)) if match else 999999
                items.append({
                    "era": current["era"],
                    "year": clean(year),
                    "title": title,
                    "author": author,
                    "typeKey": cls,
                    "typeName": mapping.get(cls, cls),
                    "sort": -number if "ДБЯ" in year else number,
                })

with (root / "media.json").open("w", encoding="utf-8") as handle:
    json.dump(items, handle, ensure_ascii=False, indent=2)

print(f"Parsed {len(items)} media entries")
