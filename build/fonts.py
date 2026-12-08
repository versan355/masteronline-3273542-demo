"""Скачивает нужные начертания Manrope и JetBrains Mono (кириллица + латиница)
в build/fonts и собирает build/fonts.css — без обращения к Google при просмотре."""
import pathlib
import re
import urllib.request

UA = ("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
      "(KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36")
CSS_URL = ("https://fonts.googleapis.com/css2?"
           "family=Manrope:wght@400..800&family=JetBrains+Mono:wght@400..700&display=swap")
ROOT = pathlib.Path(__file__).resolve().parent
FONTS = ROOT / "fonts"
FONTS.mkdir(exist_ok=True)
OUT = ROOT / "fonts.css"

WANT = {"cyrillic", "latin"}


def fetch(url: str) -> bytes:
    req = urllib.request.Request(url, headers={"User-Agent": UA})
    with urllib.request.urlopen(req, timeout=60) as response:
        return response.read()


def main() -> None:
    css = fetch(CSS_URL).decode("utf-8")
    blocks = re.findall(r"/\*\s*([a-z-]+)\s*\*/\s*(@font-face\s*\{[^}]+\})", css)
    out = []
    seen = set()
    for subset, block in blocks:
        if subset not in WANT:
            continue
        family = re.search(r"font-family:\s*'([^']+)'", block).group(1)
        url = re.search(r"url\((https://[^)]+\.woff2)\)", block).group(1)
        name = f"{family.lower().replace(' ', '-')}-{subset}.woff2"
        if name not in seen:
            (FONTS / name).write_bytes(fetch(url))
            seen.add(name)
            print("скачано", name)
        block = block.replace(url, f"fonts/{name}")
        out.append(f"/* {family} · {subset} */\n{block}")

    OUT.write_text("\n".join(out) + "\n", encoding="utf-8")
    print("собрано", OUT, len(out), "правил")


if __name__ == "__main__":
    main()
