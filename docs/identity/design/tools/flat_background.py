"""Stitch 생성 그림의 빈 바탕(밝고 채도 낮고 선에서 떨어진 곳)에 생기는 사선, 가로 격자 잔무늬를 고르게 편다.

캐릭터, 선, 색 있는 사물은 건드리지 않고, 바탕끼리만 섞는 흐림(normalized convolution)으로 사물 색이 번지지 않게 한다.
WB2 셀프 테스트 결과 그림(web/self-test/<테스트>/results)에 쓴다.

사용(저장소 루트):
  uv run --with numpy==2.1.3 --with pillow==11.0.0 --with scipy==1.14.1 \
    python docs/identity/design/tools/flat_background.py <입력> <출력> [sigma=16]
"""
import sys, numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, maximum_filter, minimum_filter, binary_dilation, binary_opening
src, dst = sys.argv[1], sys.argv[2]
sig = float(sys.argv[3]) if len(sys.argv) > 3 else 16
a = np.asarray(Image.open(src).convert('RGB')).astype(np.float64)
L = a.mean(axis=2)
mx, mn = a.max(axis=2), a.min(axis=2)
sat = (mx - mn) / np.maximum(mx, 1)
Ls = gaussian_filter(L, 1.2)
rng = maximum_filter(Ls, 9) - minimum_filter(Ls, 9)
dark = binary_dilation(L < 150, iterations=5)          # 선 주변은 건드리지 않음
bg = (L > 185) & (sat < 0.28) & (rng < 26) & ~dark
bg = binary_opening(bg, iterations=2)
m = bg.astype(np.float64)
# 바탕끼리만 섞는 흐림(사물 색이 번지지 않게)
num = np.stack([gaussian_filter(a[..., c] * m, sig) for c in range(3)], -1)
den = gaussian_filter(m, sig)[..., None]
smooth = np.where(den > 1e-3, num / np.maximum(den, 1e-3), a)
w = gaussian_filter(m, 2.0)[..., None] * m[..., None]   # 가장자리 부드럽게
out = a * (1 - w) + smooth * w
Image.fromarray(np.clip(out, 0, 255).round().astype(np.uint8)).save(dst, quality=95)
print(src.split('/')[-1], f'bg {m.mean():.2f}')
