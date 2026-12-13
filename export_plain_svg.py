"""Finalize existing plain SVG exports for Figma without reserializing artwork.

Run python export_plain_svg.py after exporting the individual page layers.
Running it on already grouped pages leaves their bytes unchanged.
"""
from pathlib import Path
from xml.etree import ElementTree as ET

PAGES = Path(__file__).resolve().parent / "04_export" / "plain_svg"
GROUP = "{http://www.w3.org/2000/svg}g"


def group_page(data: bytes) -> bytes:
    root = ET.fromstring(data)
    if root.tag != "{http://www.w3.org/2000/svg}svg" or not len(root):
        raise ValueError("Expected a nonempty SVG page")
    if len(root) == 1 and root[0].tag == GROUP and root[0].get("id") == "page":
        return data
    if any(el.get("id") == "page" for el in root.iter()):
        raise ValueError("The page ID is already used by another layer")
    # Preserve the exporter's exact XML, including text spacing and data URIs.
    if not data.startswith(b"<svg "):
        raise ValueError("Unexpected SVG opening tag")
    start = data.index(b">") + 1
    end = data.rindex(b"</svg>")
    result = data[:start] + b'<g id="page">' + data[start:end] + b"</g>" + data[end:]
    grouped = ET.fromstring(result)
    if len(grouped) != 1 or grouped[0].tag != GROUP or len(grouped[0]) != len(root):
        raise ValueError("Incomplete page group")
    return result


if __name__ == "__main__":
    for page in sorted(PAGES.glob("*.svg")):
        original = page.read_bytes()
        grouped = group_page(original)
        if grouped != original:
            page.write_bytes(grouped)
        print(page.name, len(grouped))
