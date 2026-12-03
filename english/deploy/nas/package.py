"""Package the English notebook for a dedicated NAS web root."""

import argparse
import re
from pathlib import Path
from shutil import copyfile
from tempfile import TemporaryDirectory


NAS = Path(__file__).resolve().parent
ENGLISH = NAS.parents[1]
MODULE_SPECIFIER = re.compile(r"""(['"]\.\.?/[^'"\s]+)\.mjs(?=['"?#])""")
RUNTIME_ASSETS = {".css", ".mjs", ".mp3", ".svg", ".ttf", ".txt"}


def package(output: Path) -> None:
    html = (ENGLISH / "index.html").read_text(encoding="utf-8")
    hall_link = 'class="back-hall" href="../index.html"'
    app_script = 'src="./app.mjs?'
    if html.count(hall_link) != 1 or html.count(app_script) != 1:
        raise ValueError("英语入口的返回链接或脚本引用已变更，请更新 NAS 打包脚本。")

    with TemporaryDirectory(prefix=".english-nas-", dir=output.parent) as temporary:
        site = Path(temporary) / "site"
        book = site / "play" / "english"
        book.mkdir(parents=True)
        copyfile(NAS / "index.html", site / "index.html")
        (book / "index.html").write_text(
            html.replace(hall_link, 'class="back-hall" href="../../"').replace(
                app_script, 'src="./app.js?'
            ),
            encoding="utf-8",
        )

        assets = list(ENGLISH.iterdir())
        for folder in ("audio", "books", "fonts"):
            assets.extend((ENGLISH / folder).rglob("*"))
        for asset in sorted(assets):
            if not asset.is_file() or asset.suffix not in RUNTIME_ASSETS:
                continue
            target = book / asset.relative_to(ENGLISH)
            target.parent.mkdir(parents=True, exist_ok=True)
            if asset.suffix == ".mjs":
                # The NAS serves .js with a JavaScript MIME type.
                source = asset.read_text(encoding="utf-8")
                target.with_suffix(".js").write_text(
                    MODULE_SPECIFIER.sub(r"\1.js", source), encoding="utf-8"
                )
            else:
                copyfile(asset, target)

        site.rename(output)


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("output", type=Path, help="输出到一个尚不存在的目录")
    args = parser.parse_args()
    output = args.output.absolute()
    if output.exists() or output.is_symlink():
        parser.error(f"输出目录已经存在：{output}")
    package(output)
    print(output)


if __name__ == "__main__":
    main()
