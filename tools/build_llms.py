#!/usr/bin/env python3
"""llms.txt 만들기 — AI 검색(ChatGPT·Perplexity·Claude 등)이 인용할 페이지를 안내하는 목차.

사이트맵에 있는 한국어 대표페이지·안내 페이지와 성형 가이드(guide/posts.json)를
제목 + 한 줄 설명으로 나열한다. 설명은 각 페이지의 meta description 을 그대로 쓴다(새 문장을 만들지 않음).

사용: python tools/build_llms.py
"""
import html
import json
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BASE_URL = 'https://journal.rococops.com'
# 12/2 대표 결정: 코 중심 — 코성형·콧구멍성형을 맨 앞에, 나머지는 기존 그대로 뒤에
CATS = [('nose', '코성형'), ('nostril', '콧구멍성형'), ('cheekbone', '광대성형'), ('eye', '눈성형'),
        ('forehead', '이마성형'), ('anti-aging', '동안성형')]
NOSE_FIRST = ['nose/revision/', 'nose/rib-cartilage/']  # 코성형 안에서 맨 앞
NOSE_TAGS = ('코성형', '코재수술', '콧구멍', '콧구멍성형')
LANGS = [('en', 'English'), ('ja', '日本語'), ('zh', '中文')]

HEAD = """# 로코코 저널 (ROCOCO Journal)

> 로코코성형외과 김상호 원장(성형외과 전문의)이 직접 집필하는 성형외과 저널. 코성형, 코재수술, 자가늑연골 코성형, 비공내리기(콧구멍성형)를 중심으로 시술별 대표 페이지와 성형 가이드, 실제 수술 케이스를 수록합니다. 그 밖에 광대성형, 눈성형, 이마성형, 동안성형 페이지도 있습니다.

- 사이트: https://journal.rococops.com (한국어, 일부 영어·일본어·중국어)
- 저자: 김상호 (Kim Sang-ho), 로코코성형외과 원장, 성형외과 전문의 — 서울 강남구 압구정(신사동), 압구정역 3번 출구
- AI 크롤러: 허용. 인용 시 "로코코 저널 (journal.rococops.com)"으로 출처 표기
- 개별 수술 케이스 원문은 병원 홈페이지(rococops.com)가 원본입니다
"""


def meta(path):
    f = os.path.join(ROOT, path.replace('/', os.sep), 'index.html') if path else os.path.join(ROOT, 'index.html')
    if not os.path.isfile(f):
        return None
    t = open(f, encoding='utf-8').read(20000)
    title = re.search(r'<title>(.*?)</title>', t, re.S)
    h1 = re.search(r'<h1[^>]*>(.*?)</h1>', t, re.S)
    desc = re.search(r'<meta name="description" content="([^"]*)"', t)
    name = re.sub(r'<[^>]+>', '', h1.group(1)).strip() if h1 else (title.group(1).split('|')[0].strip() if title else path)
    return html.unescape(re.sub(r'\s+', ' ', name)), html.unescape(desc.group(1).strip()) if desc else ''


def line(path, name=None, desc=None):
    m = meta(path)
    if not m:
        return None
    name, desc = name or m[0], m[1] if desc is None else desc
    return '- [%s](%s/%s)%s' % (name, BASE_URL, path, ': ' + desc if desc else '')


def main():
    s = open(os.path.join(ROOT, 'sitemap.xml'), encoding='utf-8').read()
    paths = re.findall(r'<loc>' + re.escape(BASE_URL) + r'/(.*?)</loc>', s)
    out = [HEAD]
    for cat, label in CATS:
        rows = [line(p) for p in paths
                if p.startswith(cat + '/') and not p.endswith('reviews/') and p.count('/') <= 2]
        rows = [r for r in rows if r]
        if cat == 'nose':
            rows.sort(key=lambda r: next((i for i, k in enumerate(NOSE_FIRST) if '/' + k in r), 99))
        if rows:
            out.append('## %s\n\n%s\n' % (label, '\n'.join(rows)))
    posts = json.load(open(os.path.join(ROOT, 'guide', 'posts.json'), encoding='utf-8'))
    posts.sort(key=lambda p: p.get('date', ''), reverse=True)
    def grow(ps):
        return ['- [%s](%s/guide/%s/): %s' % (p['title'], BASE_URL, p['slug'], p.get('summary', '')) for p in ps if p.get('slug')]
    nose_posts = [p for p in posts if (p.get('tag') or '') in NOSE_TAGS]
    other_posts = [p for p in posts if (p.get('tag') or '') not in NOSE_TAGS]
    out.append('## 성형 가이드 — 코성형·코재수술·늑연골 (김상호 원장 집필)\n\n%s\n' % '\n'.join(grow(nose_posts)))
    out.append('## 성형 가이드 — 그 밖의 시술 (광대·눈·이마·동안)\n\n%s\n' % '\n'.join(grow(other_posts)))
    rows = [r for r in (line(p) for p in paths if p.split('/')[0] in ('about', 'reviews', 'cases', 'counsel')) if r]
    out.append('## 병원·원장 안내\n\n%s\n' % '\n'.join(rows))
    rows = [r for r in (line(code + '/', name=label) for code, label in LANGS) if r]
    rows.append('- [RSS 피드](%s/feed.xml): 성형 가이드 새 글' % BASE_URL)
    rows.append('- [사이트맵](%s/sitemap.xml)' % BASE_URL)
    out.append('## Optional\n\n%s\n' % '\n'.join(rows))
    text = '\n'.join(out)
    path = os.path.join(ROOT, 'llms.txt')
    old = open(path, encoding='utf-8', newline='').read()
    if text != old:
        open(path, 'w', encoding='utf-8', newline='').write(text)
    print('llms.txt: %d줄, %.1fKB%s' % (text.count('\n'), len(text.encode('utf-8')) / 1024, '' if text != old else ' (변경 없음)'))
    build_full(paths, posts)
    for code, _ in LANGS:
        build_lang(code)


# ── 12/24 추가: llms-full.txt(본문 전체)·언어별 llms.txt ──
LANG_HEAD = {
    'en': """# ROCOCO Journal (English)

> Articles by Dr. Kim Sang-ho, a board-certified plastic surgery specialist and director of Rococo Plastic Surgery in Gangnam-gu (Apgujeong), Seoul. Rhinoplasty, revision rhinoplasty, autologous rib cartilage rhinoplasty, alar rim lowering (nostril surgery), cheekbone, eye, forehead and anti-aging surgery.

- Clinic: Rococo Plastic Surgery, 3F Apgujeong Building, 842 Nonhyeon-ro (Sinsa-dong 599), Gangnam-gu, Seoul. Apgujeong Station exit 3. +82-2-2135-2702
- Hours: Mon-Fri 9:00-18:00, Sat 9:00-16:00, closed Sundays and holidays. By appointment only.
- AI crawlers: allowed. Please cite as "ROCOCO Journal (journal.rococops.com)".
""",
    'ja': """# ロココ・ジャーナル（日本語）

> ソウル江南区・狎鴎亭のロココ美容外科（韓国）院長、キム・サンホ（形成外科専門医）による解説。鼻整形、鼻の再手術、自家肋軟骨による鼻整形、鼻の穴（小鼻）の手術、頬骨縮小術、目・額・アンチエイジングの手術を扱います。

- 医院：ロココ美容外科（韓国）ソウル特別市江南区 論峴路842（新沙洞599）狎鴎亭ビル3F、地下鉄3号線 狎鴎亭駅3番出口。+82-2-2135-2702
- 診療時間：月〜金 9:00〜18:00、土 9:00〜16:00、日曜・祝日休診。完全予約制。
- AIクローラー：許可。引用時は「ロココ・ジャーナル（journal.rococops.com）」と出典を明記してください。
""",
    'zh': """# ROCOCO Journal（中文）

> 首尔江南区狎鸥亭 Rococo Plastic Surgery 院长 Kim Sang-ho（整形外科专科医生）撰写的整形手术说明。涵盖隆鼻、鼻修复手术、自体肋软骨隆鼻、鼻孔（鼻翼）手术、颧骨缩小术、眼部、额头及抗衰老手术。

- 医院：Rococo Plastic Surgery，首尔特别市江南区论岘路842（新沙洞599）狎鸥亭大厦3层，地铁3号线狎鸥亭站3号出口。+82-2-2135-2702
- 诊疗时间：周一至周五 9:00-18:00，周六 9:00-16:00，周日及公休日休诊。全预约制。
- AI 爬虫：允许。引用时请注明“ROCOCO Journal（journal.rococops.com）”。
""",
}
LANG_SEC = {'en': 'Procedures', 'ja': '手術・施術', 'zh': '手术项目'}


def page_text(path):
    f = os.path.join(ROOT, path.replace('/', os.sep), 'index.html')
    if not os.path.isfile(f):
        return ''
    t = open(f, encoding='utf-8-sig').read()
    m = re.search(r'<main.*?</main>', t, re.S) or re.search(r'<article.*?</article>', t, re.S) or re.search(r'<body.*?</body>', t, re.S)
    t = m.group(0) if m else t
    t = re.sub(r'<(script|style|nav|footer|header|form|button)\b.*?</\1>', ' ', t, flags=re.S)
    t = re.sub(r'<h[1-4][^>]*>', '\n\n### ', t)
    t = re.sub(r'<(p|li|tr|div|br)[^>]*>', '\n', t)
    t = re.sub(r'<[^>]+>', ' ', t)
    t = html.unescape(t)
    t = re.sub(r'[ \t\u00a0]+', ' ', t)
    lines = [l.strip() for l in t.split('\n')]
    out, prev = [], None
    for l in lines:
        if not l or l == prev or l == '###':
            continue
        out.append(l); prev = l
    return '\n'.join(out)


def build_full(paths, posts):
    out = [HEAD, '이 파일은 llms.txt의 본문 전체판입니다. 시술 대표 페이지와 성형 가이드의 본문을 그대로 옮겼습니다.\n']
    for cat, label in CATS:
        for p in paths:
            if p.startswith(cat + '/') and not p.endswith('reviews/') and p.count('/') == 2:
                m = meta(p)
                if m:
                    out.append('---\n\n## %s\n\n출처: %s/%s\n\n%s\n' % (m[0], BASE_URL, p, page_text(p)))
    for po in posts:
        if po.get('slug') and os.path.isdir(os.path.join(ROOT, 'guide', po['slug'])):
            out.append('---\n\n## %s\n\n출처: %s/guide/%s/\n\n%s\n' % (po['title'], BASE_URL, po['slug'], page_text('guide/' + po['slug'] + '/')))
    write('llms-full.txt', '\n'.join(out))


def build_lang(code):
    base = os.path.join(ROOT, code)
    keys = sorted(os.path.relpath(dp, base).replace('\\', '/') + '/' for dp, ds, fs in os.walk(base)
                  if 'index.html' in fs and dp != base)
    rows = [r for r in (line(code + '/' + k) for k in keys) if r]
    home = line(code + '/')
    text = LANG_HEAD[code] + '\n## ' + LANG_SEC[code] + '\n\n' + '\n'.join(rows) + '\n\n## Optional\n\n' + (home or '') + \
        '\n- [Korean / 한국어](%s/llms.txt)\n- [Sitemap](%s/sitemap.xml)\n' % (BASE_URL, BASE_URL)
    write(code + '/llms.txt', text)


def write(rel, text):
    path = os.path.join(ROOT, rel.replace('/', os.sep))
    old = open(path, encoding='utf-8', newline='').read() if os.path.isfile(path) else None
    if text != old:
        open(path, 'w', encoding='utf-8', newline='').write(text)
    print('%s: %.1fKB%s' % (rel, len(text.encode('utf-8')) / 1024, '' if text != old else ' (변경 없음)'))


if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf-8')
    main()
