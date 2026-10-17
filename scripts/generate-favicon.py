"""Generate favicon assets from the same pixel grid used on the homepage. Requires Pillow."""
from pathlib import Path
import re
from PIL import Image, ImageDraw
source = Path('src/lib/portrait-pixels.ts').read_text()
palette = dict(re.findall(r"([a-z]): '(#[0-9a-f]+)'", source))
rows = re.findall(r"'([.a-z]{30})'", source)
canvas = Image.new('RGBA', (40, 40))
draw = ImageDraw.Draw(canvas)
rects = []
for y, row in enumerate(rows):
    for x, key in enumerate(row):
        if key in palette:
            color = palette[key]
            draw.point((x + 5, y + 1), fill=color)
            rects.append(f'<rect x="{x+5}" y="{y+1}" width="1" height="1" fill="{color}"/>')
Path('static/favicon.svg').write_text('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40" shape-rendering="crispEdges">' + ''.join(rects) + '</svg>\n')
canvas.resize((80, 80), Image.Resampling.NEAREST).save('static/favicon.png')
