from pathlib import Path

root = Path(__file__).resolve().parent
allow = {
    "index.html",
    "media-network.html",
    "total-marketing.html",
    "viral.html",
    "medical-marketing.html",
}
index_meta = '<meta name="robots" content="index, follow" />'
noindex_meta = '<meta name="robots" content="noindex, nofollow" />'

for path in sorted(root.glob("*.html")):
    text = path.read_text(encoding="utf-8")
    if 'name="robots"' in text:
        # replace existing robots meta
        import re

        text = re.sub(
            r'<meta\s+name="robots"\s+content="[^"]*"\s*/?>',
            index_meta if path.name in allow else noindex_meta,
            text,
            count=1,
            flags=re.I,
        )
    else:
        meta = index_meta if path.name in allow else noindex_meta
        # insert after viewport if present, else after charset
        if 'name="viewport"' in text:
            text = text.replace(
                '<meta name="viewport" content="width=device-width,initial-scale=1" />',
                '<meta name="viewport" content="width=device-width,initial-scale=1" />\n  ' + meta,
                1,
            )
        elif "<head>" in text.lower():
            # case-sensitive common pattern
            text = text.replace("<head>", "<head>\n  " + meta, 1)
            if meta not in text:
                text = text.replace("<head>", "<head>\n  " + meta, 1)
        else:
            print("skip", path.name)
            continue
    path.write_text(text, encoding="utf-8")
    print(("index" if path.name in allow else "noindex"), path.name)

# components / admin left alone unless public HTML without robots
admin = root / "admin" / "index.html"
if admin.exists():
    t = admin.read_text(encoding="utf-8")
    if 'name="robots"' not in t:
        t = t.replace("<head>", "<head>\n  " + noindex_meta, 1)
        admin.write_text(t, encoding="utf-8")
        print("noindex admin/index.html")
