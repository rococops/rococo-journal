# en/ja/zh 원장 소개·오시는 길·자주 묻는 질문 페이지 만들기 (12/24 AI 점수 점검 제안 1)
# 내용 출처: 한국어 /about/ 인사말(원문 번역), 각 언어 홈의 원장·위치·해외 환자 FAQ 칸(이미 공개된 번역),
#           각 언어 시술 페이지 FAQ(data/landing/i18n). 새 사실은 넣지 않는다.
# 실행: python -X utf8 tools/build_about_i18n.py
import html, json, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import i18n_schema as S

SITE = 'https://journal.rococops.com'
LANGS = ('en', 'ja', 'zh')
e = lambda t: html.escape(str(t), quote=True)

# 한국어 /about/ 인사말 번역 (원문 문장 순서 그대로)
GREETING = {
    'en': [
        "Putting a hand on someone's face is a serious matter that can change that person's life.",
        "When we make an important decision, what information do we actually have?",
        "The most important things are:",
        "First, the surgeon's skill and experience.",
        "Second, you should find a surgeon who removes the possibility of complications through thoroughly hygienic surgical management, one who is meticulous to the point of obsession in every respect, at least when it comes to surgery.",
        "Third, you should find a surgeon who looks after you like family, even long after the surgery.",
        "But unless they work at the same hospital, even fellow plastic surgeons find it hard to know exactly which surgeon operates well and who takes proper care of patients.",
        "Then who knows?",
        "\u201cThe staff who work alongside the surgeon know best.\u201d",
        "The operating room nurses who operate beside the surgeon every day know, and the outpatient coordinators who provide aftercare and listen to complaints know best of all.",
        "In the end, the doctor to whom hospital staff entrust their own faces, and the surgeries of their parents, siblings and friends, is the most trustworthy doctor.",
        "When I worked at a large hospital with many plastic surgeons, the staff called me the \u201cdoctor for acquaintances.\u201d",
        "Looking back on my path as a plastic surgeon, what I am proudest of is that most of the staff I work with trust me and ask me to operate on the people they love.",
        "Now Dr. Kim Sang-ho, that \u201cinside information,\u201d the doctor for acquaintances, will welcome every patient who comes to Rococo, one by one, with the heart I have for my own beloved family, beyond that of an acquaintance.",
    ],
    'ja': [
        "人の顔に手を加えることは、その人の人生を変えるかもしれない大切なことです。",
        "大切なことを決めるとき、私たちはどれだけの情報を持っているでしょうか。",
        "いちばん大切なのは、",
        "第一に、医師の手術の腕と経験です。",
        "第二に、徹底した衛生管理で副作用の可能性をなくす医師、少なくとも手術に関しては病的なほどすべてに徹底している医師を探すことです。",
        "第三に、手術から長い時間がたっても、家族のように診てくれる医師を探すことです。",
        "ところが、どの医師の手術が上手か、患者さんをきちんと管理しているかは、同じ形成外科医でも同じ病院で働いていない限り、正確に知るのは難しいものです。",
        "では、誰が知っているのでしょうか。",
        "「一緒に働くスタッフがいちばんよく知っています。」",
        "毎日そばで一緒に手術をする手術室の看護師が知っていますし、術後のケアをして患者さんの不満に耳を傾ける外来のコーディネーターがいちばんよく知っています。",
        "結局、病院のスタッフが自分の顔を任せ、両親や兄弟姉妹、友人の手術を任せる医師こそ、いちばん信頼できる医師です。",
        "私は多くの形成外科医が勤める大病院で働いていた頃、スタッフの間で「知人担当の医師」と呼ばれていました。",
        "形成外科医の道を歩んできて、私がいちばん誇りに思っているのは、一緒に働くスタッフのほとんどが私を信頼し、大切な人の手術を任せてくれることです。",
        "これからは、その「内部情報」である知人担当の医師キム・サンホが、ロココにいらっしゃるお一人お一人を、知人を超えて大切な家族を迎える気持ちでお迎えします。",
    ],
    'zh': [
        "在一个人的脸上动手术，是可能改变这个人一生的重要事情。",
        "在做重要决定的时候，我们究竟掌握多少信息呢？",
        "最重要的是：",
        "第一，医生的手术实力和经验。",
        "第二，要找一位通过彻底的卫生手术管理杜绝副作用可能性的医生，至少在手术这件事上，要找一位在各方面都近乎苛刻、一丝不苟的医生。",
        "第三，要找一位即使手术后过了很长时间，仍像家人一样照顾您的医生。",
        "但是，哪位医生手术做得好、是否认真管理患者，即使是同行的整形外科医生，只要不在同一家医院工作，也很难准确知道。",
        "那么，谁知道呢？",
        "“一起工作的员工最清楚。”",
        "每天在旁边一起手术的手术室护士知道，术后负责护理、倾听患者意见的门诊协调员最清楚。",
        "归根结底，医院员工愿意把自己的脸、把父母、兄弟姐妹和朋友的手术托付给他的医生，才是最值得信赖的医生。",
        "我在有许多整形外科医生任职的大型医院工作时，被员工们称为“熟人专属医生”。",
        "走在整形外科医生这条路上，我最自豪的是，一起工作的大多数员工都信任我，把自己所爱之人的手术托付给我。",
        "现在，作为这份“内部信息”的熟人专属医生，金相浩院长将以对待挚爱家人的心情，迎接每一位来到洛可可的顾客。",
    ],
}

# 한국어 /about/ '주요 진료 분야' 번역 (원문 12개 그대로)
FIELDS = {
    'en': ('Main areas of practice', ['Revision rhinoplasty', 'Rib cartilage rhinoplasty', 'Septal cartilage rhinoplasty', 'Alar rim lowering', 'Alar rim raising', 'Alar base reduction', 'Nostril reduction', '15-minute cheekbone reduction', 'Cheekbone revision', 'Endoscopic forehead lift', 'Ptosis correction (eye shape correction)', 'Lower eyelid fat repositioning']),
    'ja': ('主な診療分野', ['鼻の再手術', '自家肋軟骨の鼻整形', '鼻中隔軟骨による鼻整形', '鼻孔縁下降術（小鼻下げ）', '小鼻挙上術', '小鼻縮小術', '鼻孔縮小術', '15分頬骨縮小術', '頬骨の再手術', '内視鏡下額リフト', '眼瞼下垂矯正（目つき矯正）', '目の下の脂肪再配置']),
    'zh': ('主要诊疗领域', ['鼻修复手术', '自体肋软骨隆鼻', '鼻中隔软骨隆鼻', '鼻孔缘下降术', '鼻翼上提术', '鼻翼缩小术', '鼻孔缩小术', '15分钟颧骨缩小术', '颧骨修复手术', '内窥镜额头提升术', '眼睑下垂矫正（眼型矫正）', '眼下脂肪重置']),
}

T = {
    'en': dict(home='Home', about='About Dr. Kim Sang-ho', loc='Location & Hours', faq='Frequently Asked Questions',
               about_title='Dr. Kim Sang-ho, Board-Certified Plastic Surgeon | Rococo Plastic Surgery, Seoul',
               about_desc='Greeting, career and procedures of Dr. Kim Sang-ho, board-certified plastic surgeon and director of Rococo Plastic Surgery in Gangnam-gu (Apgujeong), Seoul.',
               loc_title='Location & Hours | Rococo Plastic Surgery, Apgujeong, Gangnam-gu, Seoul',
               loc_desc='Rococo Plastic Surgery: 3F Apgujeong Building, 842 Nonhyeon-ro (Sinsa-dong 599), Gangnam-gu, Seoul. Apgujeong Station exit 3. Mon-Fri 9-18, Sat 9-16. By appointment only.',
               faq_title='FAQ | Rococo Plastic Surgery, Seoul - Dr. Kim Sang-ho',
               faq_desc='Questions from international patients and Dr. Kim Sang-ho\'s answers on rhinoplasty, revision rhinoplasty, nostril, cheekbone, eye and forehead surgery, collected in one place.',
               greeting='Greeting', career='Career', procs='Procedure pages', more='More',
               faq_intro='Questions from patients abroad, and the questions Dr. Kim Sang-ho answers on each procedure page, collected in one place.',
               faq_general='For international patients', stations='The nearest station is Apgujeong Station. You can also come by subway from the Sinsa, Nonhyeon, Sinnonhyeon and Gangnam station area.',
               bus_h='Bus', bus='Branch: 4318, 4419, 4412 / Trunk: 147, 148, 240, 301, 352, 362, 463, 472 / Express: 6800',
               addr_full='3F Apgujeong Building, 842 Nonhyeon-ro (Sinsa-dong 599), Gangnam-gu, Seoul, Korea', addr_h='Address', sub_h='Subway', tel_h='Phone', hours_h='Clinic Hours', map='Open in Google Maps'),
    'ja': dict(home='ホーム', about='キム・サンホ院長のご紹介', loc='アクセス・診療時間', faq='よくある質問',
               about_title='キム・サンホ院長のご紹介（形成外科専門医）｜ロココ美容外科（韓国・ソウル）',
               about_desc='ソウル江南区・狎鴎亭のロココ美容外科（韓国）キム・サンホ院長（形成外科専門医）のごあいさつ、経歴、手術の解説ページをご紹介します。',
               loc_title='アクセス・診療時間｜ロココ美容外科（韓国・ソウル江南区 狎鴎亭）',
               loc_desc='ロココ美容外科（韓国）はソウル江南区 論峴路842（新沙洞599）狎鴎亭ビル3F、地下鉄3号線 狎鴎亭駅3番出口。月〜金9:00〜18:00、土9:00〜16:00、完全予約制です。',
               faq_title='よくある質問｜ロココ美容外科（韓国）キム・サンホ院長',
               faq_desc='海外からの患者様によくいただくご質問と、鼻整形・鼻の再手術・小鼻・頬骨・目・額の手術についてキム・サンホ院長がお答えした質問をまとめました。',
               greeting='ごあいさつ', career='経歴', procs='手術の解説ページ', more='詳しく見る',
               faq_intro='海外の患者様からよくいただくご質問と、各手術ページでキム・サンホ院長がお答えしている質問を一か所にまとめました。',
               faq_general='海外からいらっしゃる患者様へ', stations='最寄り駅は狎鴎亭駅です。新沙駅・論峴駅・新論峴駅・江南駅方面からも地下鉄でお越しいただけます。',
               bus_h='バス', bus='支線バス：4318、4419、4412／幹線バス：147、148、240、301、352、362、463、472／広域バス：6800',
               addr_full='韓国 ソウル特別市 江南区 論峴路842（新沙洞599）狎鴎亭ビル3F', addr_h='住所', sub_h='地下鉄', tel_h='電話', hours_h='診療時間', map='Google マップで開く'),
    'zh': dict(home='首页', about='金相浩院长简介', loc='地址与诊疗时间', faq='常见问题',
               about_title='金相浩院长简介（整形外科专科医生）｜洛可可整形外科（首尔）',
               about_desc='首尔江南区狎鸥亭洛可可整形外科院长金相浩（整形外科专科医生）的问候与经历。从面诊、手术到术后管理均由院长亲自负责，没有代理手术，并附各手术介绍页面。',
               loc_title='地址与诊疗时间｜洛可可整形外科（首尔江南区狎鸥亭）',
               loc_desc='洛可可整形外科位于首尔江南区论铉路842（新沙洞599）狎鸥亭大厦3层，地铁3号线狎鸥亭站3号出口。周一至周五9:00-18:00，周六9:00-16:00，全预约制。',
               faq_title='常见问题｜洛可可整形外科（首尔）金相浩院长',
               faq_desc='汇总海外患者关于咨询语言、预约方式、恢复期的常见问题，以及金相浩院长对隆鼻、鼻修复、鼻孔、颧骨、眼部、额头手术相关问题的解答。',
               greeting='院长问候', career='经历', procs='手术介绍页面', more='查看详情',
               faq_intro='将海外患者的常见问题，以及金相浩院长在各手术页面中解答的问题汇总在一处。',
               faq_general='海外患者常见问题', stations='最近的地铁站是狎鸥亭站，从新沙站、论铉站、新论铉站、江南站一带也可乘地铁前来。',
               bus_h='公交', bus='支线：4318、4419、4412／干线：147、148、240、301、352、362、463、472／广域：6800',
               addr_full='韩国 首尔特别市 江南区 论铉路842（新沙洞599）狎鸥亭大厦3层', addr_h='地址', sub_h='地铁', tel_h='电话', hours_h='诊疗时间', map='在 Google 地图中打开'),
}
PAGES = {'about': 'about/', 'loc': 'about/location/', 'faq': 'about/faq/'}


def section_lines(home, sid):
    m = re.search(r'<section[^>]*id="%s".*?</section>' % sid, home, re.S)
    if not m:
        return []
    t = re.sub(r'<[^>]+>', '\n', m.group(0))
    return [l.strip() for l in html.unescape(t).split('\n') if l.strip()]


def home_faq(home):
    m = re.search(r'<section[^>]*id="faq".*?</section>', home, re.S)
    out = []
    for q, a in re.findall(r'<(?:h3|summary|button)[^>]*>(.*?)</(?:h3|summary|button)>\s*(?:<[^>]+>\s*)*?<p[^>]*>(.*?)</p>', m.group(0), re.S):
        q = html.unescape(re.sub(r'<[^>]+>', '', q)).strip(); a = html.unescape(re.sub(r'<[^>]+>', '', a)).strip()
        if q and a:
            out.append((q, a))
    return out


def proc_pages(lang):
    base = os.path.join(ROOT, lang)
    out = []
    for dp, ds, fs in os.walk(base):
        if 'index.html' in fs and dp != base and not os.path.relpath(dp, base).startswith('about'):
            k = os.path.relpath(dp, base).replace('\\', '/')
            s = open(os.path.join(dp, 'index.html'), encoding='utf-8-sig').read()
            h1 = re.search(r'<h1[^>]*>(.*?)</h1>', s, re.S)
            out.append((k, html.unescape(re.sub(r'<[^>]+>', '', h1.group(1))).strip()))
    return sorted(out)


def shell(lang, key, title, desc, body, ld, img):
    t = T[lang]
    page = PAGES[key]
    url = f'{SITE}/{lang}/{page}'
    proc_src = open(os.path.join(ROOT, lang, 'nose', 'revision', 'index.html'), encoding='utf-8-sig').read()
    analytics = proc_src[proc_src.index('<head>') + len('<head>'):proc_src.index('<meta charset')]
    header = re.search(r'<header class="site-header lp-i18n-header".*?</header>', proc_src, re.S).group(0)
    header = re.sub(r'href="/(en|ja|zh)/nose/revision/"', lambda m: f'href="/{m.group(1)}/{page}"', header)
    tail = proc_src[proc_src.index('<script>\n(function(){var btn'):]
    tail = tail[:tail.index('</script>') + len('</script>')]
    home = open(os.path.join(ROOT, lang, 'index.html'), encoding='utf-8-sig').read()
    footer = re.search(r'<footer class="site-footer">.*?</footer>', home, re.S).group(0).replace('href="../', 'href="/')
    alts = [('ko', f'{SITE}/{page}')] + [(l, f'{SITE}/{l}/{page}') for l in LANGS]
    hreflang = ''.join(f'<link rel="alternate" hreflang="{l}" href="{u}">\n' for l, u in alts) + f'<link rel="alternate" hreflang="x-default" href="{SITE}/{page}">\n'
    crumbs = [(t['home'], f'{SITE}/{lang}/')] + ([(t['about'], f'{SITE}/{lang}/about/')] if key != 'about' else []) + [(t[key], url)]
    ld = ld + [{"@context": "https://schema.org", "@type": "BreadcrumbList", "itemListElement": [
        {"@type": "ListItem", "position": i + 1, "name": n, "item": u} for i, (n, u) in enumerate(crumbs)]}]
    crumb_html = ''.join((f'<a href="{u.replace(SITE, "")}">{e(n)}</a><span>›</span>' if i < len(crumbs) - 1 else f'<span>{e(n)}</span>') for i, (n, u) in enumerate(crumbs))
    return f'''<!DOCTYPE html>
<html lang="{lang}">
<head>{analytics}<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>{e(title)}</title>
<meta name="description" content="{e(desc)}">
<meta property="og:title" content="{e(t[key])} | Rococo Plastic Surgery">
<meta property="og:description" content="{e(desc)}">
<meta property="og:image" content="{img}">
<meta name="twitter:card" content="summary_large_image">
<meta property="og:url" content="{url}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="로코코성형외과 저널">
<link rel="canonical" href="{url}">
{hreflang}<script type="application/ld+json">
{json.dumps(ld, ensure_ascii=False, indent=2)}
</script>
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link href="https://cdn.jsdelivr.net/gh/moonspam/NanumSquare@2.0/nanumsquare.css" rel="stylesheet">
<link rel="stylesheet" href="/css/style.css">
</head>
<body>
{header}
<main>
<section class="section lp"><div class="container lp-narrow">
  <div class="lp-hero-crumb" style="margin-bottom:1rem">{crumb_html}</div>
  <h1 class="lp-h2" style="font-size:2rem">{e(t[key])}</h1>
{body}
</div></section>
</main>
{footer}
{tail}
<script src="/js/source.js"></script>
</body>
</html>
'''


def build(lang):
    t = T[lang]
    home = open(os.path.join(ROOT, lang, 'index.html'), encoding='utf-8-sig').read()
    doc = section_lines(home, 'doctor')
    cred_start = next(i for i, l in enumerate(doc) if l in ('Board-Certified Plastic Surgeon', '形成外科専門医', '整形外科专科医生'))
    doc = [l for l in doc if not l.endswith('→')]
    intro, creds = doc[2:cred_start], doc[cred_start:]
    procs = proc_pages(lang)
    plist = ''.join(f'<li><a href="/{lang}/{k}/">{e(n)}</a></li>' for k, n in procs)
    phys = S.physician(lang)
    # 1) 원장 소개
    body = (''.join(f'<p>{e(l)}</p>' for l in intro) +
            f'<h2 class="lp-h3">{e(t["greeting"])}</h2>' + ''.join(f'<p>{e(l)}</p>' for l in GREETING[lang]) +
            f'<h2 class="lp-h3">{e(t["career"])}</h2><ul>' + ''.join(f'<li>{e(l)}</li>' for l in creds) + '</ul>' +
            f'<h2 class="lp-h3">{e(FIELDS[lang][0])}</h2><ul>' + ''.join(f'<li>{e(x)}</li>' for x in FIELDS[lang][1]) + '</ul>' +
            f'<h2 class="lp-h3">{e(t["procs"])}</h2><ul>{plist}</ul>' +
            f'<p><a href="/{lang}/about/location/">{e(t["loc"])} →</a> · <a href="/{lang}/about/faq/">{e(t["faq"])} →</a></p>')
    ld = [{"@context": "https://schema.org", "@type": "AboutPage", "name": t['about_title'], "url": f'{SITE}/{lang}/about/', "inLanguage": lang,
           "mainEntity": dict(phys, **{"description": t['about_desc'], "knowsAbout": [n for _, n in procs]}), "publisher": S.clinic(lang)}]
    write(lang, 'about', shell(lang, 'about', t['about_title'], t['about_desc'], body, ld, f'{SITE}/images/about/doctor-1.jpg'))
    # 2) 오시는 길
    maps = re.search(r'href="(https://maps\.google\.com/[^"]+)"', home)
    loc = section_lines(home, 'location')
    sub_i = next(i for i, l in enumerate(loc) if 'Apgujeong Station' in l or '狎鴎亭駅' in l or '狎鸥亭站' in l)
    sub_lines = loc[sub_i:sub_i + (2 if lang == 'en' else 3)]
    hours = ''.join(f'<tr><th style="text-align:left;padding:.3rem 1rem .3rem 0">{e(a)}</th><td>{e(b)}</td></tr>' for a, b in zip(loc[3:9:2], loc[4:10:2]))
    body = (f'<p>{e(loc[1])}</p>' +
            f'<h2 class="lp-h3">{e(t["hours_h"])}</h2><table>{hours}</table>' +
            f'<h2 class="lp-h3">{e(t["addr_h"])}</h2><p>{e(t["addr_full"])}</p><p>{e(t["tel_h"])}: <a href="tel:+82221352702">+82-2-2135-2702</a></p>' +
            (f'<p><a href="{e(maps.group(1))}" target="_blank" rel="noopener">{e(t["map"])} →</a></p>' if maps else '') +
            f'<h2 class="lp-h3">{e(t["sub_h"])}</h2>' + ''.join(f'<p>{e(l)}</p>' for l in sub_lines) + f'<p>{e(t["stations"])}</p>' +
            f'<h2 class="lp-h3">{e(t["bus_h"])}</h2><p>{e(t["bus"])}</p>' +
            f'<p><a href="/{lang}/about/">{e(t["about"])} →</a> · <a href="/{lang}/about/faq/">{e(t["faq"])} →</a></p>')
    c = S.clinic(lang, full=True)
    c.update({"openingHoursSpecification": [
        {"@type": "OpeningHoursSpecification", "dayOfWeek": ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"], "opens": "09:00", "closes": "18:00"},
        {"@type": "OpeningHoursSpecification", "dayOfWeek": "Saturday", "opens": "09:00", "closes": "16:00"}],
        "physician": S.physician(lang, with_clinic=False), "image": f"{SITE}/images/about/interior/01-lobby.webp"})
    if maps:
        c["hasMap"] = maps.group(1)
    ld = [dict({"@context": "https://schema.org"}, **c)]
    write(lang, 'loc', shell(lang, 'loc', t['loc_title'], t['loc_desc'], body, ld, f'{SITE}/images/about/interior/01-lobby.webp'))
    # 3) 자주 묻는 질문
    groups = [(t['faq_general'], f'/{lang}/', home_faq(home))]
    for k, n in procs:
        d = json.load(open(os.path.join(ROOT, 'data', 'landing', 'i18n', lang, k.replace('/', '-') + '.json'), encoding='utf-8'))
        groups.append((n, f'/{lang}/{k}/', [(q['q'], q['a']) for q in d.get('faq', [])]))
    body = f'<p>{e(t["faq_intro"])}</p>'
    allq = []
    for name, href, qs in groups:
        if not qs:
            continue
        body += f'<h2 class="lp-h3" style="margin-top:2.5rem"><a href="{href}">{e(name)}</a></h2>'
        for q, a in qs:
            body += f'<h3 style="font-size:1rem;font-weight:700;margin:1.2rem 0 .4rem">{e(q)}</h3><p>{e(a)}</p>'
            allq.append({"@type": "Question", "name": q, "acceptedAnswer": {"@type": "Answer", "text": a}})
    body += f'<p style="margin-top:2rem"><a href="/{lang}/about/">{e(t["about"])} →</a> · <a href="/{lang}/about/location/">{e(t["loc"])} →</a></p>'
    ld = [{"@context": "https://schema.org", "@type": "FAQPage", "name": t['faq_title'], "url": f'{SITE}/{lang}/about/faq/', "inLanguage": lang,
           "author": S.physician(lang), "mainEntity": allq}]
    write(lang, 'faq', shell(lang, 'faq', t['faq_title'], t['faq_desc'], body, ld, f'{SITE}/images/about/doctor-1.jpg'))
    print(lang, 'FAQ', len(allq), '개', '경력', len(creds), '줄')


def write(lang, key, text):
    p = os.path.join(ROOT, lang, PAGES[key].replace('/', os.sep), 'index.html')
    os.makedirs(os.path.dirname(p), exist_ok=True)
    open(p, 'w', encoding='utf-8', newline='\n').write(text)


if __name__ == '__main__':
    for lang in LANGS:
        build(lang)
