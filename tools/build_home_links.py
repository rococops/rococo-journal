"""홈(index.html)에 '시술별 상세 안내(대표페이지 21개)'와 '최신 성형 가이드' 섹션을 넣는다. 다시 실행해도 안전.

- 위치: 히어로 바로 아래, '최근 케이스' 앞 (<!-- HOME-LINKS --> 표시로 감쌈)
- 대표페이지: data/landing/*.json 21개 / 가이드: guide/posts.json 최신 6편
- 새 가이드가 발행되면 다시 실행:  python tools/build_landing.py && python tools/build_home_links.py
사용: python tools/build_home_links.py
"""
import os, re, json, glob, html, sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import guide_links

BASE = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
e = html.escape
START, END = '<!-- HOME-LINKS -->', '<!-- /HOME-LINKS -->'
# 12/2 대표 결정: 코 중심 노출 — 코성형·콧구멍성형을 앞에, 나머지는 기존 그대로 뒤에
CATS = [('nose', '코성형'), ('nostril', '콧구멍성형'), ('cheekbone', '광대성형'),
        ('forehead', '이마성형'), ('eye', '눈성형'), ('anti-aging', '동안성형')]
# 코성형 카드 안에서 맨 앞에 둘 시술 (코재수술 → 자가늑연골)
NOSE_FIRST = ['nose/revision', 'nose/rib-cartilage']
# 홈 '최신 성형 가이드'에 보일 태그 (코 관련만)
HOME_GUIDE_TAGS = ('코성형', '코재수술', '콧구멍', '콧구멍성형')


# 카테고리 카드 사진 (홈 '시술 카테고리'와 같은 사진)
THUMBS = {'cheekbone': '1-4.jpg', 'nose': '2-4.jpg', 'nostril': '3-2.jpg',
          'forehead': '4-2.jpg', 'eye': '9-1.jpg', 'anti-aging': '6-1.jpg'}


def landing_chips():
    by_cat = {}
    for p in sorted(glob.glob(os.path.join(BASE, 'data', 'landing', '*.json'))):
        d = json.load(open(p, encoding='utf-8'))
        page = d['page'].strip('/')
        name = re.sub(r'\s*[（(][^（()）]*[)）]$', '', d['seo']['h1'])
        by_cat.setdefault(page.split('/')[0], []).append((page, name))
    cards = ''
    for cat, label in CATS:
        items = by_cat.get(cat, [])
        if cat == 'nose':
            items = sorted(items, key=lambda x: (NOSE_FIRST.index(x[0]) if x[0] in NOSE_FIRST else 99))
        if not items:
            continue
        rows = ''.join(f'<a href="{pg}/"><span>{e(nm)}</span><i aria-hidden="true">→</i></a>' for pg, nm in items)
        cards += (f'<div class="home-lp-card home-lp-{cat}">'
                  f'<div class="home-lp-img" style="background-image:url(images/thumbnails/{THUMBS[cat]})">'
                  f'<span class="home-lp-name">{label}</span><span class="home-lp-n">{len(items)}개 시술</span></div>'
                  f'<div class="home-lp-list">{rows}</div></div>')
    return cards


def column_count():
    """원장님 칼럼(수술 케이스 글) 수 — 카테고리 하위 폴더 중 숫자 이름 폴더. 10 단위로 내림해 '580개 이상'처럼 쓴다."""
    n = 0
    for cat, _ in CATS:
        for d in glob.glob(os.path.join(BASE, cat, '*', '')):
            n += sum(1 for x in os.listdir(d) if x.isdigit() and os.path.isdir(os.path.join(d, x)))
    return n // 10 * 10


def build():
    cards = ''.join(guide_links.card(p, '') for p in [p for p in guide_links.posts() if (p.get('tag') or '') in HOME_GUIDE_TAGS][:6])
    return f'''{START}
<section class="section home-lp-section">
  <div class="container">
    <div class="home-lp-head">
      <span class="home-lp-eyebrow">PROCEDURES</span>
      <h2 class="home-lp-title">내 고민에 맞는 시술, 한 페이지로 정리했습니다</h2>
      <p class="home-lp-sub">수술 방법 · 회복 과정 · 전후사진 · 자주 묻는 질문을 시술별로 모았습니다.</p>
    </div>
    <div class="home-lp">{landing_chips()}</div>
  </div>
</section>

<section class="section home-guide-section">
  <div class="container">
    <div class="section-head">
      <h2 class="section-label">최신 성형 가이드</h2>
      <a href="guide/" class="section-more">전체 보기 →</a>
    </div>
    <div class="card-grid">{cards}</div>
  </div>
</section>
{END}
'''


def main():
    path = os.path.join(BASE, 'index.html')
    raw = open(path, 'rb').read()
    bom = raw.startswith(b'\xef\xbb\xbf')
    s = raw.decode('utf-8-sig')
    nl = '\r\n' if '\r\n' in s else '\n'
    s = s.replace('\r\n', '\n')
    block = build()
    if START in s:
        i = s.index(START)
        j = s.index(END, i) + len(END)
        s = s[:i] + block.rstrip('\n') + s[j:]
    else:
        anchor = '<!-- 최근 케이스 -->'
        assert anchor in s, '삽입 기준점 없음'
        s = s.replace(anchor, block + '\n' + anchor, 1)
    # 메인 구조화 데이터의 '○○개 이상의 수술 케이스 저널' 숫자를 실제 칼럼 수에 맞춘다
    s = re.sub(r'\d+개 이상의 수술 케이스 저널', '%d개 이상의 수술 케이스 저널' % column_count(), s)
    out = s.replace('\n', nl).encode('utf-8')
    open(path, 'wb').write((b'\xef\xbb\xbf' if bom else b'') + out)
    print('홈 링크 섹션 적용')


if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf-8')
    main()
