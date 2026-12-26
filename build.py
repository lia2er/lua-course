#!/usr/bin/env python3
"""Збирає курс в один файл index.html, який працює без інтернету та сервера.

Запуск:  python3 build.py
"""
import base64
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parent
SRC = ROOT / "src"


def text(rel):
    return (SRC / rel).read_text(encoding="utf-8")


def b64(rel):
    return base64.b64encode((SRC / rel).read_bytes()).decode("ascii")


def raw_block(block_id, body):
    """Вкладає довільний текст у <script type="text/plain">."""
    if re.search(r"</script|<!--", body, re.I):
        sys.exit(f"{block_id}: текст містить </script або <!--, вкласти його не можна")
    return f'<script type="text/plain" id="{block_id}">{body}</script>'


FONTS = [
    ("Onest", "onest-cyrillic.woff2", "U+0301,U+0400-045F,U+0490-0491,U+04B0-04B1,U+2116"),
    ("Onest", "onest-latin.woff2", "U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+20AC,U+2122,U+2212"),
    ("JetBrains Mono", "jbmono-cyrillic.woff2", "U+0301,U+0400-045F,U+0490-0491,U+04B0-04B1,U+2116"),
    ("JetBrains Mono", "jbmono-latin.woff2", "U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+2000-206F,U+20AC,U+2122,U+2212"),
]


def fonts_css():
    return "\n".join(
        f'@font-face{{font-family:"{family}";font-weight:100 900;font-display:swap;'
        f'src:url(data:font/woff2;base64,{b64("fonts/" + file)}) format("woff2");unicode-range:{rng}}}'
        for family, file, rng in FONTS
    )


def main():
    lessons = "\n".join(p.read_text(encoding="utf-8") for p in sorted((SRC / "lessons").glob("*.md")))
    parts = {
        "STYLE": fonts_css() + "\n" + text("style.css"),
        "BLOCKS": "\n".join([
            raw_block("src-lessons", lessons),
            raw_block("src-cheatsheet", text("cheatsheet.md")),
            raw_block("src-wasmoon", text("vendor/wasmoon.js")),
            raw_block("src-worker", text("worker.js")),
            raw_block("src-prelude", text("prelude.lua")),
            raw_block("src-wasm", b64("vendor/glue.wasm")),
        ]),
        "APP": text("app.js"),
    }
    html = re.sub(r"\{\{(\w+)\}\}", lambda m: parts[m.group(1)], text("template.html"))
    out = ROOT / "index.html"
    out.write_text(html, encoding="utf-8")
    print(f"{out.name}: {out.stat().st_size / 1024:.0f} КБ")


if __name__ == "__main__":
    main()
