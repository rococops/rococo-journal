# 후기 목록·전후사진 모음 공개용 모자이크 썸네일 만들기 (2026-12-03)
# lock_reviews.mjs --lists-apply 가 부름: python tools/make_mosaic.py jobs.json
# jobs.json = [{"out": "images/mosaic/xxxx.png", "src": "로컬 파일 경로 또는 https 주소"}]
# 원본을 가로 10칸으로 줄여 저장 — 화면에선 크게 늘려(픽셀) 보여서 얼굴·부위를 알아볼 수 없음
import json, os, sys, io, urllib.request
from PIL import Image

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
W = 10
jobs = json.load(open(sys.argv[1], encoding='utf-8'))
made = fail = 0
for j in jobs:
    out = os.path.join(ROOT, j['out'])
    if os.path.exists(out):
        continue
    try:
        src = j['src']
        if src.startswith('http'):
            req = urllib.request.Request(src, headers={'User-Agent': 'Mozilla/5.0'})
            data = urllib.request.urlopen(req, timeout=20).read()
            im = Image.open(io.BytesIO(data))
        else:
            im = Image.open(src)
        im = im.convert('RGB')
        h = max(1, round(im.height * W / im.width))
        im = im.resize((W, h), Image.BOX)
        os.makedirs(os.path.dirname(out), exist_ok=True)
        im.save(out, 'PNG', optimize=True)
        made += 1
    except Exception as e:
        fail += 1
        print('모자이크 실패:', j['src'], e, file=sys.stderr)
print(f'모자이크 새로 {made}장, 실패 {fail}장')
