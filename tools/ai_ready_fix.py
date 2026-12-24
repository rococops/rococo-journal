# 저널 AI-ready 빈칸 채우기 (12/24, ai_ready_audit.py 결과 기준). 여러 번 돌려도 같은 결과(이미 있으면 건너뜀).
# 화면 글·원장 원문은 건드리지 않는다. 바꾸는 것: <head> 메타, 구조화 데이터, 빈 alt, robots, 사이트맵 hreflang.
# 실행: python -X utf8 tools/ai_ready_fix.py
import json, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE = 'https://journal.rococops.com'
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import i18n_schema as S

LD = re.compile(r'(<script type="application/ld\+json">)(.*?)(</script>)', re.S)
SKIP_DIRS = {'.git', '.claude', 'node_modules', 'drafts_local', 'admin'}
cnt = {}


def bump(k, n=1):
    cnt[k] = cnt.get(k, 0) + n


def rd(p):
    b = open(p, 'rb').read()
    return b.startswith(b'\xef\xbb\xbf'), b.decode('utf-8-sig')


def wr(p, bom, s):
    open(p, 'wb').write((b'\xef\xbb\xbf' if bom else b'') + s.encode('utf-8'))


def dump_like(raw, d):
    if '\n' in raw.strip():
        lead = raw[:len(raw) - len(raw.lstrip())]; trail = raw[len(raw.rstrip()):]
        out = json.dumps(d, ensure_ascii=False, indent=2)
        if '\r\n' in raw:
            out = out.replace('\n', '\r\n')
        return lead + out + trail
    return json.dumps(d, ensure_ascii=False, separators=(',', ':'))


def lang_of(rel):
    top = rel.split('/')[0]
    return top if top in ('en', 'ja', 'zh') else 'ko'


def html_files():
    for dp, ds, fs in os.walk(ROOT):
        ds[:] = [d for d in ds if d not in SKIP_DIRS]
        for f in fs:
            if f == 'index.html':
                p = os.path.join(dp, f)
                yield p, os.path.relpath(p, ROOT).replace('\\', '/')


HOME_NAME = {'ko': '홈', 'en': 'Home', 'ja': 'ホーム', 'zh': '首页'}


def crumb(lang, items):
    return {"@context": "https://schema.org", "@type": "BreadcrumbList", "itemListElement": [
        {"@type": "ListItem", "position": i + 1, "name": n, "item": u} for i, (n, u) in enumerate(items)]}


def fix_page(p, rel):
    bom, s = rd(p)
    o = s
    lang = lang_of(rel)
    nl = '\r\n' if '\r\n' in s else '\n'
    canon = re.search(r'<link rel="canonical" href="([^"]+)">', s)
    # 1) twitter:card
    if 'twitter:card' not in s and '<meta property="og:' in s:
        m = re.search(r'<meta property="og:image" content="[^"]*">', s) or re.search(r'<meta property="og:title" content="[^"]*">', s)
        s = s[:m.end()] + nl + '<meta name="twitter:card" content="summary_large_image">' + s[m.end():]
        bump('twitter:card')
    # 2) 번역 없는 한국어 페이지: 자기 자신 hreflang + x-default
    if lang == 'ko' and canon and 'hreflang=' not in s:
        u = canon.group(1)
        s = s.replace(canon.group(0), canon.group(0) + nl + f'<link rel="alternate" hreflang="ko" href="{u}">' + nl + f'<link rel="alternate" hreflang="x-default" href="{u}">', 1)
        bump('hreflang(자기)')
    # 3) 구조화 데이터
    blocks = LD.findall(s)
    types = []
    for _, raw, _ in blocks:
        try:
            d = json.loads(raw)
        except Exception:
            continue
        for x in (d if isinstance(d, list) else d.get('@graph', [d])):
            t = x.get('@type'); types += t if isinstance(t, list) else [t]
    page = rel[:-len('index.html')]
    if lang != 'ko':
        page = page[len(lang) + 1:]
    def fix_ld(m):
        raw = m.group(2)
        try:
            d = json.loads(raw)
        except Exception:
            return m.group(0)
        ch = False
        nodes = d if isinstance(d, list) else d.get('@graph', [d])
        for x in nodes:
            if not isinstance(x, dict):
                continue
            t = x.get('@type')
            # 홈·위치: 병원 = MedicalClinic + 진료시간 + 의사
            if t in ('MedicalBusiness', 'LocalBusiness') and (rel in ('index.html', 'about/location/index.html')):
                x['@type'] = 'MedicalClinic'; ch = True
                x.setdefault('openingHoursSpecification', [
                    {"@type": "OpeningHoursSpecification", "dayOfWeek": ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"], "opens": "09:00", "closes": "18:00"},
                    {"@type": "OpeningHoursSpecification", "dayOfWeek": "Saturday", "opens": "09:00", "closes": "16:00"}])
                x.setdefault('geo', {"@type": "GeoCoordinates", "latitude": 37.5241, "longitude": 127.0287})
                x.setdefault('medicalSpecialty', 'PlasticSurgery')
                if 'physician' not in x:
                    x['physician'] = {"@type": "Physician", "name": "김상호", "jobTitle": "대표원장", "medicalSpecialty": "PlasticSurgery",
                                      "hasCredential": S.credential('ko'), "image": f"{SITE}/images/about/doctor-1.jpg"}
                bump('병원→MedicalClinic')
            # 한국어 시술 대표페이지: MedicalProcedure 설명
            if t == 'MedicalWebPage' and isinstance(x.get('about'), dict) and x['about'].get('@type') == 'MedicalProcedure' and not x['about'].get('description') and x.get('description'):
                x['about'].update({"description": x['description'], "url": x.get('url'), "procedureType": "https://schema.org/SurgicalProcedure"})
                part = page.split('/')[0]
                if part in S.BODY:
                    x['about']['bodyLocation'] = S.BODY[part].get(lang, S.BODY[part]['en'])
                ch = True; bump('MedicalProcedure 설명')
        if ch:
            return m.group(1) + dump_like(raw, d) + m.group(3)
        return m.group(0)
    s = LD.sub(fix_ld, s)
    # 4) BreadcrumbList 없는 곳: 외국어 시술(홈→시술), 한국어 소개·위치·FAQ
    if 'BreadcrumbList' not in types and canon:
        items = None
        h1 = re.search(r'<h1[^>]*>(.*?)</h1>', s, re.S)
        name = re.sub(r'\s+', ' ', re.sub(r'<[^>]+>', '', h1.group(1))).strip() if h1 else None
        if lang != 'ko' and page.count('/') == 2 and name:
            items = [(HOME_NAME[lang], f'{SITE}/{lang}/'), (name, canon.group(1))]
        elif rel in ('about/index.html', 'about/faq/index.html', 'about/location/index.html') and name:
            items = [('홈', f'{SITE}/')] + ([('원장 소개', f'{SITE}/about/')] if rel != 'about/index.html' else []) + [(name, canon.group(1))]
        if items:
            blk = '<script type="application/ld+json">' + nl + json.dumps(crumb(lang, items), ensure_ascii=False, indent=2).replace('\n', nl) + nl + '</script>'
            s = s.replace('</head>', blk + nl + '</head>', 1)
            bump('BreadcrumbList')
    # 5) 외국어 홈 사례 사진 빈 alt → 그 칸 제목 + 사례 사진
    if lang != 'ko' and page == '' and 'alt=""' in s:
        word = {'en': 'case photo', 'ja': '症例写真', 'zh': '案例照片'}[lang]
        out, last = [], ''
        for part in re.split(r'(<h[23][^>]*>.*?</h[23]>|<img [^>]*>)', s, flags=re.S):
            if re.match(r"<h[23]", part):
                last = re.sub(r'\s+', ' ', re.sub(r'<[^>]+>', '', part)).strip()
            elif part.startswith('<img') and 'alt=""' in part and last:
                part = part.replace('alt=""', f'alt="{last} {word}"' if lang == 'en' else f'alt="{last}の{word}"' if lang == 'ja' else f'alt="{last}{word}"', 1)
                bump('alt')
            out.append(part)
        s = ''.join(out)
    if s != o:
        wr(p, bom, s)


def fix_robots():
    p = os.path.join(ROOT, 'robots.txt'); bom, s = rd(p)
    add = [b for b in ('OAI-SearchBot', 'Perplexity-User', 'Meta-ExternalAgent', 'CCBot', 'DuckAssistBot', 'MistralAI-User', 'Yeti')
           if f'User-agent: {b}\n' not in s.replace('\r\n', '\n')]
    if add:
        nl = '\r\n' if '\r\n' in s else '\n'
        blk = ''.join(f'User-agent: {b}{nl}Allow: /{nl}{nl}' for b in add)
        s = s.replace('Sitemap:', blk + 'Sitemap:', 1)
        wr(p, bom, s); bump('robots 봇', len(add))


def fix_sitemap():
    p = os.path.join(ROOT, 'sitemap.xml'); bom, s = rd(p)
    if 'xmlns:xhtml' not in s:
        s = s.replace('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
                      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">', 1)
    langs = ('en', 'ja', 'zh')
    keys = sorted({os.path.relpath(dp, os.path.join(ROOT, 'en')).replace('\\', '/') + '/'
                   for dp, ds, fs in os.walk(os.path.join(ROOT, 'en')) if 'index.html' in fs and dp != os.path.join(ROOT, 'en')})
    groups = [''] + keys  # '' = 홈
    n = 0
    for k in groups:
        alts = [('ko', f'{SITE}/{k}')] + [(l, f'{SITE}/{l}/{k}') for l in langs if os.path.isfile(os.path.join(ROOT, l, k, 'index.html'))]
        if len(alts) < 2:
            continue
        links = ''.join(f'\n    <xhtml:link rel="alternate" hreflang="{l}" href="{u}"/>' for l, u in alts) + \
                f'\n    <xhtml:link rel="alternate" hreflang="x-default" href="{SITE}/{k}"/>'
        for _, u in alts:
            m = re.search(r'(<url>\s*<loc>' + re.escape(u) + r'</loc>)(.*?)(</url>)', s, re.S)
            if m and 'xhtml:link' not in m.group(2):
                body = m.group(2).rstrip()
                s = s[:m.start()] + m.group(1) + body + links + '\n  ' + m.group(3) + s[m.end():]
                n += 1
    wr(p, bom, s); bump('사이트맵 hreflang 주소', n)


if __name__ == '__main__':
    for p, rel in html_files():
        fix_page(p, rel)
    fix_robots()
    fix_sitemap()
    print(json.dumps(cnt, ensure_ascii=False))
