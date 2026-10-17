"""Trace the reference onto a fixed grid. Requires Pillow; output is editable SVG pixels."""
from PIL import Image, ImageDraw
from pathlib import Path
import json

source = Image.open('static/me.png').convert('RGB')
# Explicit silhouette removes the reference's painted background.
outline = [(473,88),(535,88),(535,108),(596,108),(596,130),(640,130),(640,151),(661,151),(661,193),(707,193),(707,173),(749,173),(749,215),(728,215),(728,237),(770,237),(770,258),(791,258),(791,280),(812,280),(812,322),(832,322),(832,404),(813,404),(813,490),(792,511),(812,511),(812,617),(790,617),(790,638),(770,638),(770,660),(750,660),(750,683),(729,683),(729,705),(707,705),(707,747),(664,747),(664,768),(641,768),(641,790),(620,790),(620,811),(598,811),(598,833),(557,833),(557,854),(514,854),(514,875),(385,875),(385,854),(363,854),(363,833),(343,833),(343,811),(322,811),(322,789),(300,789),(300,769),(279,769),(279,726),(258,726),(258,662),(236,662),(236,490),(215,490),(215,447),(236,447),(236,383),(215,383),(215,362),(194,362),(194,322),(215,322),(215,301),(236,301),(236,280),(215,280),(215,258),(194,258),(194,173),(237,173),(237,194),(322,194),(322,173),(301,173),(301,151),(280,151),(280,130),(301,130),(301,108),(363,108),(363,130),(493,130),(493,108),(473,108)]
mask=Image.new('1', source.size); ImageDraw.Draw(mask).polygon(outline, fill=1)
palette={'h':'#2d211b','b':'#403029','l':'#594034','g':'#57483e','s':'#e4a06d','f':'#f8be89','w':'#ffd09d','d':'#c88b60'}
colors={k:tuple(bytes.fromhex(v[1:])) for k,v in palette.items()}
rows=[]
for y in range(37):
 row=''
 for x in range(30):
  sx,sy=round(194+(x+.5)*21.3),round(88+(y+.5)*21.3)
  if not mask.getpixel((sx,sy)): row+='.';continue
  rgb=source.getpixel((sx,sy))
  row+=min(colors,key=lambda k:sum((a-b)**2 for a,b in zip(rgb,colors[k])))
 rows.append(row)
Path('src/lib/portrait-pixels.ts').write_text('// Sampled on a fixed 30 × 37 grid, with a traced silhouette and eight-color palette.\nexport const palette: Record<string, string> = '+json.dumps(palette,indent=2)+';\nexport const rows = '+json.dumps(rows,indent=2)+';\n')
