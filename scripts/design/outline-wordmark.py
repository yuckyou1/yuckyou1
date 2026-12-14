"""Export the outlined identity from the Archivo Black font."""
import argparse
import json
from pathlib import Path
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.ttLib import TTFont

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("font", type=Path)
parser.add_argument("output", type=Path)
arguments = parser.parse_args()

font = TTFont(arguments.font)
glyphs = font.getGlyphSet()
mapping = font.getBestCmap()
units = font["head"].unitsPerEm
tracking = -73
words = {}
for word in ("RIKESH", "ARYAL"):
    pen = SVGPathPen(glyphs)
    advance = 0
    for letter in word:
        glyph = glyphs[mapping[ord(letter)]]
        glyph.draw(TransformPen(pen, (1, 0, 0, 1, advance, 0)))
        advance += font["hmtx"][mapping[ord(letter)]][0] + tracking
    words[word] = {"d": pen.getCommands()}
arguments.output.write_text(
    json.dumps({"units": units, "words": words}, indent=2) + "\n",
    encoding="utf-8",
)

