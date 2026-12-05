# Option B (Park Table): the dappled shade of a tree over the table. Deterministic; run once, output is committed.
#   python3 tools/make-leaf-shade.py  ->  src/assets/leaf-shade.webp
import math, random
from PIL import Image, ImageDraw, ImageFilter
W, H = 720, 1100
random.seed(7)
mask = Image.new('L', (W, H), 0)
d = ImageDraw.Draw(mask)
# branches of leaves: clusters along a few curved boughs coming in from the top corners
for bx, by, ang in [(-60, -40, 0.9), (W + 40, 120, 2.5), (-40, 640, 0.3), (W + 60, 900, 2.9)]:
    for i in range(160):
        t = random.random() ** 0.8
        x = bx + math.cos(ang) * t * 520 + random.gauss(0, 70)
        y = by + math.sin(ang) * t * 520 + random.gauss(0, 70)
        r = random.uniform(10, 26)
        a = random.uniform(0, math.pi)
        pts = [(x + math.cos(a + k * math.pi / 12) * r * (1 if k % 12 < 6 else 0.45) * (1.6 if k % 6 in (2, 3) else 1), y + math.sin(a + k * math.pi / 12) * r * 0.55) for k in range(24)]
        d.polygon(pts, fill=255)
mask = mask.filter(ImageFilter.GaussianBlur(4))
# light coming through the gaps: punch soft holes back out
holes = Image.new('L', (W, H), 0); h = ImageDraw.Draw(holes)
for i in range(90):
    x, y, r = random.uniform(0, W), random.uniform(0, H), random.uniform(6, 16)
    h.ellipse((x - r, y - r, x + r, y + r), fill=255)
holes = holes.filter(ImageFilter.GaussianBlur(3))
mask = Image.composite(Image.new('L', (W, H), 0), mask, holes)
out = Image.new('RGBA', (W, H), (22, 48, 34, 0))
out.putalpha(mask.point(lambda v: int(v * 0.24)))
out = out.resize((W // 2, H // 2), Image.LANCZOS)  # half size, scaled up by CSS: the shade keeps its leaf edges
out.save('src/assets/leaf-shade.webp', 'WEBP', quality=40, alpha_quality=30, method=6)
print('src/assets/leaf-shade.webp', W, H)
