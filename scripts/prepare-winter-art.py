#!/usr/bin/env python3
"""Render the Frost Forge song scenes using Pillow and the two original paintings."""
from pathlib import Path
from random import Random
from math import cos, sin, tau
from PIL import Image, ImageDraw, ImageOps, ImageEnhance

ROOT = Path(__file__).resolve().parents[1] / 'public' / 'winter'
# Track, chapter palette, landmark, placement
SCENES = (
    ('jingle-bells', 'gold', 'village', .24), ('silent-night', 'rose', 'windows', .79),
    ('holiday-weasel', 'gold', 'lanterns', .68), ('up-on-a-housetop', 'rose', 'roofs', .16),
    ('deck-the-halls', 'copper', 'clock', .76), ('krampus-workshop', 'rose', 'gears', .20),
    ('mary-christmas', 'gold', 'relay', .80), ('the-machine-thinks', 'copper', 'furnace', .28),
    ('the-snow-queen', 'ice', 'door', .73), ('hall-of-the-mountain-king', 'violet', 'arches', .23),
    ('sugar-plum', 'violet', 'crystals', .82), ('little-town', 'ice', 'echo', .23),
    ('the-ice-giants', 'ice', 'bridge', .78), ('mountain-emperor', 'gold', 'bell', .24),
    ('carol-of-the-bells', 'ice', 'shield', .77), ('mega-hyper-ultrastorm', 'ice', 'blizzard', .22),
    ('volatile-reaction', 'violet', 'core', .78), ('we-wish-you', 'gold', 'concert', .21),
    ('reawakening', 'violet', 'cylinder', .74), ('march-of-the-spoons', 'copper', 'duet', .19),
    ('village-consort', 'gold', 'dance', .76), ('frozen-star', 'ice', 'star', .27),
    ('jingle-calm', 'gold', 'windows', .57),
)
COLORS = {'gold': (250,204,124), 'rose': (252,151,167), 'copper': (250,169,112),
          'ice': (129,222,244), 'violet': (186,151,253)}
SIZE = 1280, 720

def create_scene(track, palette, landmark, placement):
    rng = Random(track)
    guardian = landmark in ('shield', 'blizzard', 'core')
    original = Image.open(ROOT / ('frost-warden.jpg' if guardian else 'expedition.jpg')).convert('RGB')
    scene = ImageOps.fit(original, SIZE, centering=(placement,.43 if guardian else .53))
    scene = ImageEnhance.Color(scene).enhance(.72)
    overlay = Image.new('RGBA', SIZE, (12,21,43,103))
    draw = ImageDraw.Draw(overlay)
    accent = COLORS[palette]
    x, y = int(SIZE[0]*placement), 392
    shadow = (9,21,34,215)
    glow = (*accent,186)
    for i in range(9):
        floor = 631 + i*10
        ridge = [(j, floor-rng.randrange(8,37)) for j in range(-20,1320,90)]
        draw.polygon(ridge+[(1320,720),(-20,720)],fill=(31+i*3,55+i*3,82+i*3,126))
    for _ in range(155):
        sx, sy = rng.randint(0,1279), rng.randint(7,680)
        radius = rng.choice((1,1,2,3))
        draw.ellipse((sx-radius,sy-radius,sx+radius,sy+radius),fill=(*accent,rng.randrange(36,150)))
    if landmark in ('village','roofs','windows','concert','dance'):
        for delta in range(-208,210,70):
            left = x+delta
            height = rng.randint(45,125)
            floor = 563+abs(delta)//9
            draw.rectangle((left,floor-height,left+57,floor),fill=shadow)
            draw.polygon(((left-8,floor-height),(left+31,floor-height-45),(left+64,floor-height)),fill=(190,219,231,210))
            for wx in (left+10,left+34):
                draw.rounded_rectangle((wx,floor-height+16,wx+12,floor-height+32),radius=4,fill=glow)
        if landmark in ('concert','dance'):
            draw.arc((x-261,270,x+253,507), 10,170,fill=glow,width=3)
            for i in range(9):
                sx=x-225+i*56
                sy=int(502-((sx-x)/20)**2)
                draw.ellipse((sx-4,sy-4,sx+4,sy+4),fill=glow)
    elif landmark in ('clock','gears','relay','furnace','cylinder','duet'):
        for cx,cy,r in [(x,y,106),(x-144,y+58,49),(x+141,y+84,71)]:
            draw.ellipse((cx-r,cy-r,cx+r,cy+r),fill=shadow,outline=glow,width=3)
            for i in range(12):
                a=i*tau/12
                draw.line((cx+cos(a)*r*.77,cy+sin(a)*r*.77,cx+cos(a)*(r+9),cy+sin(a)*(r+9)),fill=glow,width=4)
            for a in (2,5.2):
                draw.line((cx,cy,cx+cos(a)*r*.66,cy+sin(a)*r*.66),fill=glow,width=6)
            draw.ellipse((cx-8,cy-8,cx+8,cy+8),fill=glow)
        if landmark in ('relay','furnace','cylinder'):
            for i in (25,50,75):
                draw.arc((x-i*2,y-i*2,x+i*2,y+i*2),200,336,fill=(*accent,64),width=3)
    elif landmark in ('door','arches','crystals','echo','shield','blizzard','core','star'):
        draw.arc((x-165,y-204,x+165,y+143),160,380,fill=(*accent,155),width=5)
        for i in range(8):
            cx=x-242+i*67
            base=591+rng.randrange(-44,33)
            height=rng.randrange(37,158)
            tip=(cx+rng.randrange(-20,20),base-height)
            draw.polygon((tip,(cx-20,base-30),(cx-10,base),(cx+24,base-11),(cx+30,base-40)),
                         fill=(42,83,132,209),outline=glow,width=2)
            draw.line((tip,(cx+6,base-24),(cx-10,base)),fill=glow,width=2)
        if landmark in ('shield','core','star','echo'):
            for radius in (75,105,138):
                shape=[(x+cos(i*tau/6-tau/4)*radius,y+sin(i*tau/6-tau/4)*radius) for i in range(6)]
                draw.line(shape+[shape[0]],fill=(*accent,168-radius//2),width=3)
            draw.polygon(((x,y-59),(x+39,y),(x,y+65),(x-39,y)),fill=(*accent,231),outline=(244,246,255,255),width=3)
        if landmark=='blizzard':
            for i in range(32):
                sx=rng.randrange(0,1280)
                sy=rng.randrange(175,596)
                draw.line((sx,sy,sx+58,sy-22), fill=(*accent,rng.randrange(28,97)),width=2)
    else:
        draw.arc((x-230,y-110,x+220,y+152),10,171,fill=glow,width=4)
        for i in range(6):
            sx=x-177+i*70
            sy=y-30+int(sin(i*.56)*75)
            draw.line((sx,sy-63,sx,sy),fill=glow,width=2)
            draw.rounded_rectangle((sx-16,sy,sx+16,sy+42),radius=7,fill=shadow,outline=glow,width=3)
            draw.ellipse((sx-6,sy+11,sx+6,sy+32),fill=glow)
    Image.alpha_composite(scene.convert('RGBA'),overlay).convert('RGB').save(
        ROOT / f'stage-{track}.jpg',quality=81,optimize=True,progressive=False)

if __name__ == '__main__':
    for item in SCENES:
        create_scene(*item)
