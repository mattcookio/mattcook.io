"""Generate the miniature sprites. One authored cell is one portrait pixel."""

from pathlib import Path

WIDTH = 44
HEIGHT = 18

PALETTE = {
    'i': '#302a2b', 'k': '#242426', 'a': '#353535', 'A': '#606060', 'v': '#f4f4f4',
    's': '#f8be89', 'w': '#fff3db', 'W': '#e7e2d1', 'c': '#b1b5ab',
    'G': '#6f7979', 'g': '#9aa5a5', 'b': '#778ba0',
    'B': '#a6c6cf', 'D': '#4c5c75',
    'T': '#6a9b8b', 't': '#426c66', 'L': '#98bc98',
    'P': '#87769f', 'q': '#6f628b', 'p': '#51465f',
    'y': '#e4b65f', 'o': '#d9954d', 'n': '#514035',
    'H': '#ba885d', 'R': '#956b4c', 'h': '#604438'
}

# The anchor is the local neck column. Every neck meets x=22 behind the jaw.
SPRITES = [
    ('person', 'Tuxedo', 7, [
        '......ss.......',
        '.....vssv......',
        '....AvvvvA.....',
        '...AavkkvaA....',
        '...AavvvvaA....',
        '...AaAvvAaA....',
        '...Aa.Aa.aA....',
        '...vv.Aa.vv....',
        '...ss.Aa.ss....',
        '.....Aaaa......',
        '.....AaAa......',
        '.....Aa.Aa.....',
        '.....Aa.Aa.....',
        '....Aaa.aaA....',
        '....aaa.aaa....',
    ]),
    ('duck', 'Goose', 7, [
        '......ww...........',
        '......ww...........',
        '.....wwwW..........',
        '.....wwwW..........',
        '....wwwwwW.....w...',
        '...wwwwwwwW...ww...',
        '..wwwwwwwwwwwww....',
        '.wwwwWWWWwwwww.....',
        '.wwwwWWWWcwww......',
        '..wwwwWWWccww......',
        '...wwwwcccww.......',
        '....Wcccccc........',
        '.....o...o.........',
        '...oooo.oooo.......',
    ]),
    ('centaur', 'Centaur', 6, [
        '.....ss...................',
        '....sWWs..................',
        '...sWWWWs.................',
        '...s.WW.s.................',
        '...s.WW.ss................',
        '.....HHH..................',
        '....HHHHHHHHHHHHHH........',
        '...HHHHHHHHHHHHHHHH..hh...',
        '...HHHHHHHHHHHHHHHHhhh....',
        '....HHHHHHHHHHHHHHH..h....',
        '.....HHRRRRRRRRHHH...h....',
        '.....HH.RR.....HH.RR......',
        '.....HH.RR.....HH.RR......',
        '.....HH.RR.....HH.RR......',
        '....hhh.hh....hhh.hh......',
    ]),
    ('astronaut', 'Astronaut', 7, [
        '......GG.......',
        '.....cwwc......',
        '....cwwwwc.....',
        '...cwWbbWwc....',
        '...cwWbbWwc....',
        '...wwWbyWww....',
        '...ccWwwWcc....',
        '.....cGGc......',
        '.....wwww......',
        '.....wwww......',
        '.....ww.ww.....',
        '.....cw.wc.....',
        '.....ww.ww.....',
        '....www.www....',
        '....ccc.ccc....',
    ]),
    ('robot', 'Robot', 7, [
        '......GG.......',
        '......cc.......',
        '....GccccG.....',
        '..ccGccccGcc...',
        '..c.GcyycG.c...',
        '..G.GccccG.G...',
        '.cc.GcGGcG.cc..',
        '.c.cGccccGc.c..',
        '....GGGGGG.....',
        '......GG.......',
        '...GGGGGGGG....',
        '..GkkkkkkkkG...',
        '..GkgkgkgkgG...',
        '..GkcccccckG...',
        '...GGGGGGGG....',
    ]),
    ('octopus', 'Octopus', 11, [
        '..........PPP..........',
        '.........PPPPP.........',
        '........PPPPPPq........',
        '........PPPPPPq........',
        '.......PPPPPPPPq.......',
        '.......PPPPPPPPP.......',
        '..P...PPPPPPPPPPP...P..',
        '..PP.PPPPPPPPPPPPP.PP..',
        '...PPP.PPP.P.PPP.PPP...',
        '......PPP..P..PPP......',
        '..P..PPP...P...PPP..P..',
        '..PPP.PP...P...PP.PPP..',
        '......PP...P...PP......',
        '.....PP....P....PP.....',
    ]),
    ('merperson', 'Mermaid', 7, [
        '......ss',
        '.....ssss',
        '....sPPsPPs',
        '...s.ssss.s',
        '...ss.sss.ss',
        '.....TTTTT',
        '.....TLLTT',
        '......TLLT',
        '......TLTt',
        '.......TLT',
        '.......TLT',
        '......LLTTLL',
        '.....LLLTTLLL',
        '....LLLL..LLLL',
        '...LLLL....LLLL',
        '...LLL......LLL',
        '...LL........LL',
        '...L..........L',
    ]),
    ('bee', 'Bumblebee', 9, [
        '........yy.........',
        '..ccc..yyyy..ccc...',
        '.cwwwc.yyyy.cwwwc..',
        '.cwwwcyyyyyycwwwc..',
        '..cc.yyyyyyyy.cc...',
        '.....yiiiiiiy......',
        '....nyyyyyyyyn.....',
        '...n.yyyyyyyy.n....',
        '..n..yiiiiiiy..n...',
        '.....yiiiiiiy......',
        '....n.yyyyyy.n.....',
        '...n...yyyy...n....',
        '........nn.........',
    ]),
    ('wizard', 'Wizard', 7, [
        '......ss.......y...',
        '.....pPPp.....ywy..',
        '....pPPPPp.....y...',
        '...pPPPPPPp....h...',
        '..pPPPPPPPPp...h...',
        '..ss.PPPP.ss...h...',
        '.....yyyy..ssssh...',
        '.....PPPp......h...',
        '....PPPPpp.....h...',
        '....PPwPpp.....h...',
        '...PPwPPPpp....h...',
        '...PPwPPPpp....h...',
        '..PPPPwPPPpp...h...',
        '..PPPPPPPPpp...h...',
        '..pppppppppp...h...',
        '....ii..ii.....h...',
    ]),
    ('dinosaur', 'Dinosaur', 7, [
        '......TTT..........',
        '.....tTTTt.........',
        '....tTTTTTt........',
        '...ytTcccTty.......',
        '...tTTcccTTt.......',
        '..tTTcccccTTt......',
        '.wTTTcccccTTTw.....',
        '..t.TcccccT.t......',
        '....TcccccT....T...',
        '....TTcccTT...TT...',
        '....TTTTTTTTTTT....',
        '....TLT.TLTttt.....',
        '....TLT.TLT........',
        '....TTT.TTT........',
        '..wwTTT.TTTww......',
    ]),
]

# Keep deliberately tiny art on the original grid; never resample a larger sprite.
palette_keys = set()
rows_by_sprite = []
for sprite_id, label, anchor, rows in SPRITES:
    assert len(rows) <= HEIGHT, sprite_id
    origin = 22 - anchor
    authored_rows = []
    for row in rows:
        full_row = '.' * origin + row.rstrip('.')
        assert len(full_row) <= WIDTH, (sprite_id, len(full_row))
        for key in full_row:
            if key != '.':
                assert key in PALETTE, (sprite_id, key)
                palette_keys.add(key)
        authored_rows.append(full_row)
    rows_by_sprite.append((sprite_id, label, authored_rows))

header = """// Generated by scripts/generate-body-sprites.py. Edit the authored sprites there.
// Each letter is one 3×3 CSS pixel cell; dots are transparent.
export const BODY_WIDTH = 44;
export const BODY_HEIGHT = 18;

const palette: Record<string, string> = {
"""
header += ''.join(f"\t{key}: '{color}',\n" for key, color in PALETTE.items() if key in palette_keys)
header += """};

export interface BodyPixel {
 x: number;
 y: number;
 color: string;
}
export interface PixelBody {
 id: string;
 label: string;
 pixels: BodyPixel[];
}

function draw(id: string, label: string, rows: string[]): PixelBody {
 const pixels = rows.flatMap((row, y) =>
  [...row].flatMap((key, x) => {
   if (key === '.') return [];
   if (!palette[key]) throw new Error(`Unknown body pixel: ${key}`);
   return [{ x, y, color: palette[key] }];
  })
 );
 return { id, label, pixels };
}

export const bodies: PixelBody[] = [
"""
for sprite_id, label, rows in rows_by_sprite:
    header += f"\tdraw('{sprite_id}', '{label}', [\n"
    header += ',\n'.join(f"\t\t'{row}'" for row in rows) + '\n\t]),\n'
header += '];\n'
Path(__file__).resolve().parents[1].joinpath('src/lib/body-pixels.ts').write_text(header)
print(f'Generated {len(SPRITES)} miniature sprites.')
