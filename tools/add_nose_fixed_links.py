"""모든 페이지 푸터·글 사이드바에 코재수술·자가늑연골 코성형 고정 링크를 넣는다 (2026-12-02 대표 결정: 코 중심).
다시 실행해도 안전(이미 있으면 건너뜀). 생성기(templates.py, guide.mjs, review_utils.mjs, api/publish.js)에도 같은 블록이 들어 있다.
사용: python tools/add_nose_fixed_links.py [--dry]
"""
import os, re, sys, subprocess
BASE = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..')
dry = '--dry' in sys.argv
FOOT = re.compile(r'(?P<i>[ \t]*)<a href="(?P<r>[^"]*)counsel/">(?:온라인 상담|상담·예약)</a>')
SIDE = re.compile(r'(?P<a>(?P<i>[ \t]*)<a href="(?P<r>[^"]*)cases/" class="sidebar-btn">전후사진 열람 →</a>\r?\n(?P=i)?[ \t]*</div>)')
files = subprocess.run(['git', 'ls-files', '*.html'], cwd=BASE, capture_output=True, encoding='utf-8').stdout.split('\n')
nf = ns = 0
for f in files:
    if not f or f.startswith(('.claude/', 'drafts_local/')):
        continue
    p = os.path.join(BASE, f)
    t = open(p, encoding='utf-8', newline='').read()
    nl = '\r\n' if '\r\n' in t else '\n'
    o = t
    if 'footer-links' in t and not re.search(r'자가늑연골 코성형</a>\s*<a href="[^"]*counsel/">', t):
        def fr(m):
            i, r = m.group('i'), m.group('r')
            return (f'{i}<a href="{r}nose/revision/">코재수술</a>{nl}{i}<a href="{r}nose/rib-cartilage/">자가늑연골 코성형</a>{nl}' + m.group(0))
        t, n = FOOT.subn(fr, t, count=1)
        nf += n
    if 'class="article-sidebar"' in t and 'sidebar-nose-links' not in t:
        def sr(m):
            i, r = m.group('i'), m.group('r')
            card = (f'{nl}{i[:-2] if len(i) >= 2 else i}<div class="sidebar-card sidebar-nose-links">{nl}'
                    f'{i}<p class="sidebar-title">코재수술·늑연골 코성형</p>{nl}'
                    f'{i}<a href="{r}nose/revision/" class="related-link">코재수술 안내 →</a>{nl}'
                    f'{i}<a href="{r}nose/rib-cartilage/" class="related-link">자가늑연골 코성형 안내 →</a>{nl}'
                    f'{i[:-2] if len(i) >= 2 else i}</div>')
            return m.group(0) + card
        t, n = SIDE.subn(sr, t, count=1)
        ns += n
    if t != o and not dry:
        open(p, 'w', encoding='utf-8', newline='').write(t)
print('푸터 %d개, 사이드바 %d개%s' % (nf, ns, ' (dry)' if dry else ''))
