"""Stitch 그림 얼굴의 작은 얼룩을 둘레 피부색으로 덮고, 까맣게 나온 코를 연한 점으로 바꾼다.

사용(저장소 루트): uv run --with numpy==2.1.3 --with pillow==11.0.0 python docs/identity/design/tools/face_retouch.py <입력> <출력> x,y,rx,ry[,nose] ...
좌표는 입력 그림 픽셀. nose를 붙이면 덮은 뒤 가운데에 연한 점을 찍는다.
"""
import sys, numpy as np
from PIL import Image, ImageDraw, ImageFilter
im = Image.open(sys.argv[1]).convert('RGB'); a = np.asarray(im).astype(float)
H, W, _ = a.shape; yy, xx = np.mgrid[0:H, 0:W]
for spec in sys.argv[3:]:
    p = spec.split(','); x, y, r, ry = int(p[0]), int(p[1]), int(p[2]), int(p[3]); nose = len(p) > 4
    d = np.hypot(xx - x, (yy - y) * r / ry)   # 가로 r, 세로 ry 타원
    ring = (d > r + 4) & (d < r + 14) & (yy > y)                        # 아래쪽 피부에서 색을 딴다
    skin = np.median(a[ring & (a.mean(axis=2) > 170) & (a.mean(axis=2) < 245)], axis=0)
    dark = d <= r
    m = Image.fromarray((dark * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(3)).filter(ImageFilter.GaussianBlur(1.2))
    w = (np.asarray(m) / 255.0)[..., None]
    a = a * (1 - w) + skin * w
    if nose:
        dot = Image.new('L', (W, H), 0); ImageDraw.Draw(dot).ellipse((x - 4, y - 3, x + 4, y + 3), fill=255)
        w2 = (np.asarray(dot.filter(ImageFilter.GaussianBlur(1))) / 255.0)[..., None]
        a = a * (1 - w2) + np.array([214, 150, 138]) * w2
Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).save(sys.argv[2], quality=95)
