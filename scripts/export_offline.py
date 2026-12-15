#!/usr/bin/env python3
"""Export a standalone HTML and editable ZIP from the active game, no dependencies."""
from argparse import ArgumentParser
from base64 import b64encode
from hashlib import sha256
from pathlib import Path
import re
from zipfile import ZIP_DEFLATED, ZipFile, ZipInfo

MIME = {".jpg": "image/jpeg", ".jpeg": "image/jpeg", ".png": "image/png",
        ".webp": "image/webp", ".wav": "audio/wav"}
REF = re.compile(rb"""(?P<q>["'`])\./assets/(?P<name>(?:[A-Za-z0-9_-]+/)*[A-Za-z0-9_.-]+\.(?:jpe?g|png|webp|wav))(?P=q)""")
OUT = "Yinwu-Chronicles-River-Glyphs"
SCRIPT = b'<script src="./three/yinwu-street.js" vite-ignore></script>'

def asset_bytes(root, name):
    local = root / name
    if not local.resolve().is_relative_to(root.resolve()) or not local.is_file():
        raise ValueError(f"Missing or invalid asset: {name}")
    return local.read_bytes()

def main(root, out):
    src = (root / "index.html").read_bytes()
    asset_dir = root / ("public/assets" if (root / "public/assets").is_dir() else "assets")
    names = sorted({m["name"].decode("ascii") for m in REF.finditer(src)})
    if not names or b";base64," in src:
        raise ValueError("Expected editable source with external assets.")
    assets = {name: asset_bytes(asset_dir, name) for name in names}
    def inline(m):
        name = m["name"].decode("ascii")
        media = MIME[Path(name).suffix].encode("ascii")
        return m["q"] + b"data:" + media + b";base64," + b64encode(assets[name]) + m["q"]
    runtime = root / ("public/three" if (root / "public/three").is_dir() else "three")
    js = asset_bytes(runtime, "yinwu-street.js")
    license_text = asset_bytes(runtime, "LICENSE.three.txt")
    if src.count(SCRIPT) != 1:
        raise ValueError("3D local runtime tag missing")
    compiled = REF.sub(inline, src).replace(
        SCRIPT, b"<script>\n/* " + license_text + b" */\n"
        + re.sub(rb"</script", rb"<\\/script", js, flags=re.I) + b"\n</script>"
    )
    assert not REF.search(compiled)
    out.mkdir(parents=True, exist_ok=True)
    standalone = out / "standalone_playable.html"
    standalone.write_bytes(compiled)
    zip_path = out / f"{OUT}.zip"
    with ZipFile(zip_path, "w", compression=ZIP_DEFLATED, compresslevel=6) as z:
        def write(name, data):
            item = ZipInfo(name, (2026, 1, 1, 0, 0, 0))
            item.compress_type = ZIP_DEFLATED
            item.external_attr = 0o644 << 16
            z.writestr(item, data)
        write("index.html", src)
        write("three/yinwu-street.js", js)
        write("three/LICENSE.three.txt", license_text)
        for name in ("package.json", "tsconfig.json", "vite.config.ts", "metadata.json", "TEXTURE-BRIEF.md", "STREET-ART-NOTES.md", "scripts/build-street3d.mjs", "scripts/test-glyphs.cjs"):
            if (root / name).is_file():
                write(name, (root / name).read_bytes())
        for module in sorted((root / "src").rglob("*")):
            if module.is_file() and module.suffix in {".js", ".ts", ".mjs"}:
                write(module.relative_to(root).as_posix(), module.read_bytes())
        write("standalone_playable.html", compiled)
        write("scripts/export_offline.py", Path(__file__).read_bytes())
        portable = """# 子时水巷：阴雾志异 · 水纹开扉版

双击 standalone_playable.html 用 Chrome / Edge 离线试玩。开发时用 index.html + assets/，
在解压目录运行 python3 -m http.server 8000，然后打开 http://localhost:8000。
用 python3 scripts/export_offline.py --out builds 从当前源重建试玩包。

在大街点「3D 大街」切换立体场景，点「旋转看街」查看模型。只改大街、古寺外观与运河；其他区域继续使用原画。\nWASD 移动，E 互动，Q 阴阳眼。佛堂 1–4 切换世界阶段；F10 打开不写入存档的开发预览。
新档往大街南边的码头走。留意水边与桥头石刻，用 Q 阴阳眼记纹样，再到古寺内院操作香炉旁的机关。此关可选，不加剧情或消耗道具。
特写中 Esc 返回街景；按画面提示操作。
更换浏览器、预览地址或离线文件路径前，请保留原档；这个代码 ZIP 不是游戏存档的备份。
"""
        write("README.md", portable.encode())
        if (root / "AI_STUDIO_PROMPT.md").is_file():
            write("AI_STUDIO_PROMPT.md", (root / "AI_STUDIO_PROMPT.md").read_bytes())
        for name, data in assets.items():
            write("assets/" + name, data)
    for path in (standalone, zip_path):
        print(path, path.stat().st_size, sha256(path.read_bytes()).hexdigest())
    with ZipFile(zip_path) as z:
        assert z.testzip() is None
    print(f"Verified {len(assets)} referenced assets")

if __name__ == "__main__":
    ap = ArgumentParser(description=__doc__)
    ap.add_argument("--root", type=Path, default=Path(__file__).resolve().parent.parent)
    ap.add_argument("--out", type=Path, default=Path("builds"))
    args = ap.parse_args()
    main(args.root, args.out)
