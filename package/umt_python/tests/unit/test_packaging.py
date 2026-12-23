import re
from pathlib import Path

PACKAGE_ROOT = Path(__file__).resolve().parents[2]
SOURCE_ROOT = PACKAGE_ROOT / "src"


def test_every_source_package_is_distributed():
    pyproject = (PACKAGE_ROOT / "pyproject.toml").read_text(encoding="utf-8")
    listed = re.search(r"^packages = \[(.*?)\]", pyproject, re.DOTALL | re.MULTILINE)
    assert listed is not None
    expected = {
        ".".join(("umt_python", *path.parent.relative_to(SOURCE_ROOT).parts))
        for path in SOURCE_ROOT.rglob("*.py")
    }
    assert set(re.findall(r'"([^"]+)"', listed.group(1))) == expected


def test_source_does_not_import_from_src():
    offenders = [
        str(path.relative_to(SOURCE_ROOT))
        for path in SOURCE_ROOT.rglob("*.py")
        if re.search(
            r"^\s*(?:from|import) src\b",
            path.read_text(encoding="utf-8"),
            re.MULTILINE,
        )
    ]
    assert offenders == []
