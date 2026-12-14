"""Check SVG XML, accessibility and image safety with the standard library."""
from pathlib import Path
from xml.etree import ElementTree

root_dir = Path(__file__).resolve().parents[1]
namespace = "{http://www.w3.org/2000/svg}"
files = sorted((root_dir / "assets").rglob("*.svg"))
assert len(files) == 20
for file in files:
    root = ElementTree.parse(file).getroot()
    assert root.tag == f"{namespace}svg", file
    assert root.get("role") == "img", file
    assert all(root.findtext(f"{namespace}{tag}") for tag in ("title", "desc")), file
    bounds = root.get("viewBox", "").split()
    assert len(bounds) == 4 and all(float(v) > 0 for v in bounds[2:]), file
    assert bounds[2:] == [root.get("width"), root.get("height")], file
    assert all(node.tag.startswith(namespace) for node in root.iter()), file
    ids = {node.get("id") for node in root.iter() if node.get("id")}
    for node in root.iter():
        for value in node.attrib.values():
            if value.startswith("url(#"):
                assert value[5:-1] in ids, file
print(f"Parsed and checked {len(files)} accessible SVG assets.")

