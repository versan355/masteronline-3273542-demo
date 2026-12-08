"""Собирает index.html из template.html, иконок Solar и локальных шрифтов.

- build/icons/*.svg  — Solar (480 Design, CC BY 4.0) через Iconify;
  в шаблоне: {{icon:magnifer-linear}}
- build/fonts.css + build/fonts/*.woff2 — Manrope и JetBrains Mono (SIL OFL),
  скачаны build/fonts.py; вставляются в <style> как {{fonts}},
  сами файлы копируются в fonts/ рядом с index.html.

Запуск:  python build/build.py
"""
from __future__ import annotations

import pathlib
import re
import shutil
import sys

ROOT = pathlib.Path(__file__).resolve().parent
ICON_DIR = ROOT / "icons"
FONT_SRC = ROOT / "fonts"
FONT_CSS = ROOT / "fonts.css"
TEMPLATE = ROOT / "template.html"
OUTPUT = ROOT.parent / "index.html"
FONT_OUT = ROOT.parent / "fonts"

PLACEHOLDER = re.compile(r"\{\{icon:([a-z0-9-]+)\}\}")


def load_icons() -> dict[str, str]:
    icons: dict[str, str] = {}
    for path in sorted(ICON_DIR.glob("*.svg")):
        svg = path.read_text(encoding="utf-8").strip()
        # размер задаётся через font-size у .ic, атрибуты ширины/высоты только мешают
        svg = re.sub(r'\s(?:width|height)="\d+"', "", svg)
        icons[path.stem] = svg
    return icons


def copy_fonts() -> None:
    FONT_OUT.mkdir(exist_ok=True)
    for woff in FONT_SRC.glob("*.woff2"):
        shutil.copy2(woff, FONT_OUT / woff.name)


def main() -> int:
    if not TEMPLATE.exists():
        print(f"нет шаблона: {TEMPLATE}", file=sys.stderr)
        return 1

    icons = load_icons()
    html = TEMPLATE.read_text(encoding="utf-8")

    missing: set[str] = set()

    def replace(match: re.Match[str]) -> str:
        name = match.group(1)
        if name not in icons:
            missing.add(name)
            return "<!-- нет иконки: %s -->" % name
        return icons[name]

    html = PLACEHOLDER.sub(replace, html)

    if missing:
        print("не найдены иконки: " + ", ".join(sorted(missing)), file=sys.stderr)
        return 2

    fonts = FONT_CSS.read_text(encoding="utf-8") if FONT_CSS.exists() else ""
    html = html.replace("{{fonts}}", fonts)
    copy_fonts()

    OUTPUT.write_text(html, encoding="utf-8", newline="\n")
    print(f"собрано: {OUTPUT} ({OUTPUT.stat().st_size} байт, иконок: {len(icons)}, шрифтов: {len(fonts)} симв.)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
