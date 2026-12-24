# 저널 AI-ready 전수 점검 (12/24 외부 AI 점수 100점 목표)
# 언어(ko/en/ja/zh) × 페이지 유형(홈·시술·가이드·의사·위치·FAQ)별로 항목 통과율을 잰다. 로컬 파일 기준(=배포본).
# 실행: python -X utf8 tools/ai_ready_audit.py [--json out.json]
import json, os, re, sys
from collections import defaultdict

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE = 'https://journal.rococops.com'
LANGS = ('ko', 'en', 'ja', 'zh')
AI_BOTS = ('GPTBot', 'ChatGPT-User', 'OAI-SearchBot', 'PerplexityBot', 'ClaudeBot', 'Claude-SearchBot', 'Google-Extended', 'Bingbot', 'Applebot-Extended')


def read(p):
    try:
        return open(os.path.join(ROOT, p), encoding='utf-8-sig').read()
    except FileNotFoundError:
        return None


def lds(s):
    out = []
    for b in re.findall(r'<script type="application/ld\+json">(.*?)</script>', s, re.S):
        try:
            out.append(json.loads(b))
        except Exception:
            out.append({'@type': 'INVALID'})
    return out


def walk(x, acc):
    if isinstance(x, dict):
        t = x.get('@type')
        for tt in (t if isinstance(t, list) else [t]):
            if tt:
                acc[tt].append(x)
        for v in x.values():
            walk(v, acc)
    elif isinstance(x, list):
        for v in x:
            walk(v, acc)


def text_len(s, lang):
    body = re.search(r'<main.*?</main>', s, re.S) or re.search(r'<body.*?</body>', s, re.S)
    t = re.sub(r'<script.*?</script>|<style.*?</style>', ' ', body.group(0) if body else s, flags=re.S)
    t = re.sub(r'<[^>]+>', ' ', t)
    t = re.sub(r'\s+', ' ', t)
    return len(t.split()) if lang == 'en' else len(t.replace(' ', ''))


def check_page(path, lang, kind):
    s = read(path)
    if s is None:
        return None
    url = f"{SITE}/{path[:-len('index.html')]}" if path != 'index.html' else f'{SITE}/'
    acc = defaultdict(list)
    for d in lds(s):
        walk(d, acc)
    meta = lambda n: re.search(rf'<meta (?:name|property)="{re.escape(n)}" content="([^"]*)"', s)
    hl = re.findall(r'<link rel="alternate" hreflang="([^"]+)"', s)
    canon = re.search(r'<link rel="canonical" href="([^"]+)"', s)
    heads = re.findall(r'<h[23][^>]*>(.*?)</h[23]>', s, re.S)
    qs = [h for h in heads if re.search(r'[?？]\s*$', re.sub(r'<[^>]+>', '', h).strip())]
    imgs = re.findall(r'<img [^>]*>', s)
    phys = acc.get('Physician', [])
    procs = acc.get('MedicalProcedure', [])
    n = text_len(s, lang)
    r = {
        'html lang': bool(re.search(rf'<html[^>]* lang="{lang}', s)),
        'canonical(자기 주소)': bool(canon and canon.group(1).rstrip('/') == url.rstrip('/')),
        'hreflang(번역 연결, 번역 없는 한국어는 자기 자신)': len(set(hl) - {'x-default'}) >= 2 or (lang == 'ko' and 'ko' in hl),
        'x-default': 'x-default' in hl,
        'title': bool(re.search(r'<title>[^<]{10,}</title>', s)),
        'meta description': bool(meta('description') and len(meta('description').group(1)) >= 50),
        'og 4종': all(meta(k) for k in ('og:title', 'og:description', 'og:image', 'og:url')),
        'twitter:card': bool(meta('twitter:card')),
        'h1 1개': len(re.findall(r'<h1[\s>]', s)) == 1,
        'img alt': all(re.search(r'alt="[^"]+"', i) for i in imgs) if imgs else True,
        '구조화: 병원': bool(acc.get('MedicalClinic') or acc.get('MedicalBusiness')),
        '구조화: 의사+전문의': any('hasCredential' in p for p in phys),
    }
    # 유형별로 해당하는 항목만 (해당 없음은 빼고 셈)
    if kind != '홈':
        r['구조화: BreadcrumbList'] = bool(acc.get('BreadcrumbList'))
    if kind in ('시술', 'FAQ') or (kind == '홈' and 'id="faq"' in s):  # 화면에 질문·답이 있는 곳만
        r['구조화: FAQPage'] = bool(acc.get('FAQPage'))
    if kind in ('시술', '가이드', '홈', '의사', 'FAQ'):
        r['본문 분량'] = n >= {'en': 400, 'zh': 1000}.get(lang, 1200)  # 중국어는 같은 내용도 한국어보다 짧다
    if kind == 'FAQ':
        r['질문형 소제목 2개+'] = len(qs) >= 2
    if kind == '시술':
        r['구조화: MedicalProcedure 설명'] = any(p.get('description') for p in procs)
    if kind == '홈':
        r['구조화: MedicalClinic'] = bool(acc.get('MedicalClinic'))
        r['구조화: 진료시간'] = any(x.get('openingHoursSpecification') for x in acc.get('MedicalClinic', []) + acc.get('MedicalBusiness', []))
        r['구조화: 시술 목록'] = any(x.get('availableService') for x in acc.get('MedicalClinic', []) + acc.get('MedicalBusiness', []))
    if kind == '위치':
        r['구조화: 주소·좌표'] = any(x.get('geo') and x.get('address') for x in acc.get('MedicalClinic', []) + acc.get('MedicalBusiness', []))
    return r


def pages():
    out = []  # (lang, kind, path)
    proc_keys = sorted({os.path.relpath(dp, os.path.join(ROOT, 'en')).replace('\\', '/')
                        for dp, ds, fs in os.walk(os.path.join(ROOT, 'en')) if 'index.html' in fs and dp != os.path.join(ROOT, 'en') and not os.path.relpath(dp, os.path.join(ROOT, 'en')).startswith('about')})
    for lang in LANGS:
        pre = '' if lang == 'ko' else f'{lang}/'
        out.append((lang, '홈', f'{pre}index.html'))
        for k in proc_keys:
            out.append((lang, '시술', f'{pre}{k}/index.html'))
        out.append((lang, '의사', f'{pre}about/index.html'))
        out.append((lang, '위치', f'{pre}about/location/index.html'))
        out.append((lang, 'FAQ', f'{pre}about/faq/index.html'))
        gdir = os.path.join(ROOT, pre, 'guide')
        if os.path.isdir(gdir):
            for g in sorted(os.listdir(gdir)):
                if os.path.isfile(os.path.join(gdir, g, 'index.html')):
                    out.append((lang, '가이드', f'{pre}guide/{g}/index.html'))
        else:
            out.append((lang, '가이드', f'{pre}guide/index.html'))
    return out


def site_checks():
    robots = read('robots.txt') or ''
    sm = read('sitemap.xml') or ''
    r = {
        'robots: AI 봇 명시 허용': all(f'User-agent: {b}' in robots for b in AI_BOTS),
        'robots: Sitemap 줄': 'Sitemap:' in robots,
        'llms.txt': bool(read('llms.txt')),
        'llms-full.txt': bool(read('llms-full.txt')),
    }
    for lang in ('en', 'ja', 'zh'):
        r[f'{lang}/llms.txt'] = bool(read(f'{lang}/llms.txt'))
        r[f'사이트맵에 {lang} 주소'] = f'{SITE}/{lang}/' in sm
    r['사이트맵 hreflang(xhtml:link)'] = 'xhtml:link' in sm
    return r


def main():
    res = defaultdict(lambda: defaultdict(lambda: [0, 0]))  # (lang,kind) -> item -> [pass, total]
    missing = defaultdict(list)
    detail = []
    for lang, kind, p in pages():
        r = check_page(p, lang, kind)
        if r is None:
            missing[lang].append(kind if kind != '가이드' else '가이드(없음)')
            continue
        for k, v in r.items():
            res[(lang, kind)][k][0] += int(v)
            res[(lang, kind)][k][1] += 1
        detail.append((lang, kind, p, [k for k, v in r.items() if not v]))
    site = site_checks()
    tot = defaultdict(lambda: [0, 0])
    for (lang, kind), items in res.items():
        for k, (a, b) in items.items():
            tot[lang][0] += a; tot[lang][1] += b
    out = {'site': site, 'missing_pages': dict(missing),
           'score': {l: round(100 * a / b, 1) for l, (a, b) in tot.items()},
           'by_type': {f'{l}/{k}': {i: f'{a}/{b}' for i, (a, b) in v.items() if a < b} for (l, k), v in sorted(res.items())},
           'pages': len(detail)}
    print(json.dumps(out, ensure_ascii=False, indent=1))
    if '--json' in sys.argv:
        json.dump({'summary': out, 'detail': detail}, open(sys.argv[sys.argv.index('--json') + 1], 'w', encoding='utf-8'), ensure_ascii=False, indent=1)


if __name__ == '__main__':
    main()
