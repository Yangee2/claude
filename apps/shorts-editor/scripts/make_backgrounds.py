# 가로 무늬(backgrounds-src/, 1920x1080)를 확대 없이 원래 크기로 세로(1080x1920) 배경으로 만든다.
# 무늬가 위아래로 반복되는 간격(주기)을 찾아, 그 배수 높이만큼 잘라 이어 붙이므로 이음매가 안 보인다.
# 사용: python3 scripts/make_backgrounds.py [배율, 기본 1.0 — 작을수록 촘촘]
import glob, os, sys
import numpy as np
from PIL import Image

W, H = 1080, 1920
scale = float(sys.argv[1]) if len(sys.argv) > 1 else 1.0
root = os.path.join(os.path.dirname(__file__), '..')
os.makedirs(os.path.join(root, 'backgrounds'), exist_ok=True)
for f in sorted(glob.glob(os.path.join(root, 'backgrounds-src', '*.png'))):
    img = Image.open(f).convert('RGB')
    if scale != 1.0:
        img = img.resize((round(img.width * scale), round(img.height * scale)), Image.LANCZOS)
    a = np.asarray(img.convert('L'), dtype=float)
    h = a.shape[0]
    lag = min(range(8, h // 2), key=lambda p: np.abs(a[p:] - a[:-p]).mean())
    chunk = (h // lag) * lag  # 주기의 배수 중 이미지 높이 안에 드는 가장 큰 값
    x0 = (img.width - W) // 2
    piece = img.crop((x0, 0, x0 + W, chunk))
    out = Image.new('RGB', (W, H))
    for y in range(0, H, chunk):
        out.paste(piece, (0, y))
    out.save(os.path.join(root, 'backgrounds', os.path.basename(f)), optimize=True)
    print(os.path.basename(f), 'period', lag, 'chunk', chunk)
