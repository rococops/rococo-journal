# 다국어(en/ja/zh) 시술 페이지·홈 구조화데이터 보강 (12/24 외부 AI 점수 지적: en 시술 설명 비어 있음, ja 병원·의사 정보 없음)
# build_landing_i18n.py가 이 함수로 ld를 만들고, 이미 만들어진 페이지는 `python tools/i18n_schema.py`로 고친다.
SITE = 'https://journal.rococops.com'
CLINIC_NAME = {'en': 'Rococo Plastic Surgery', 'ja': 'ロココ美容外科（韓国）', 'zh': 'Rococo Plastic Surgery'}
DOCTOR = {'en': ('Kim Sang-ho', 'Dr.', 'Director'), 'ja': ('キム・サンホ', None, '院長'), 'zh': ('Kim Sang-ho', 'Dr.', 'Director')}
ADDRESS = {
    'en': ('842 Nonhyeon-ro, 3F Apgujeong Building', 'Gangnam-gu', 'Seoul'),
    'ja': ('論峴路842 狎鴎亭ビル3F', '江南区', 'ソウル'),
    'zh': ('论铉路842 狎鸥亭大厦3层', '江南区', '首尔'),
}
CRED = {'ko': '성형외과 전문의', 'en': 'Board-certified plastic surgery specialist', 'ja': '形成外科専門医', 'zh': '整形外科专科医生'}  # 각 언어 화면에 이미 쓰는 표현
BODY = {  # 페이지 경로 첫 부분 → 부위
    'nose': {'en': 'Nose', 'ja': '鼻', 'zh': '鼻'},
    'nostril': {'en': 'Nostrils', 'ja': '小鼻・鼻の穴', 'zh': '鼻孔'},
    'eye': {'en': 'Eyelids', 'ja': 'まぶた', 'zh': '眼睑'},
    'cheekbone': {'en': 'Cheekbones', 'ja': '頬骨', 'zh': '颧骨'},
    'forehead': {'en': 'Forehead', 'ja': '額', 'zh': '额头'},
    'anti-aging': {'en': 'Face', 'ja': '顔', 'zh': '面部'},
}


HOME_NAME = {'en': 'Home', 'ja': 'ホーム', 'zh': '首页'}


def credential(lang):
    c = CRED.get(lang, CRED['en'])
    return {"@type": "EducationalOccupationalCredential", "name": c, "credentialCategory": c}


def address(lang):
    st, loc, reg = ADDRESS.get(lang, ADDRESS['en'])
    return {"@type": "PostalAddress", "streetAddress": st, "addressLocality": loc, "addressRegion": reg,
            "postalCode": "06025", "addressCountry": "KR"}


def clinic(lang, full=False):
    c = {"@type": "MedicalClinic", "name": CLINIC_NAME.get(lang, CLINIC_NAME['en']), "url": f"{SITE}/{lang}/",
         "telephone": "+82-2-2135-2702", "address": address(lang)}
    if full:
        c.update({"geo": {"@type": "GeoCoordinates", "latitude": 37.5241, "longitude": 127.0287},
                  "medicalSpecialty": "PlasticSurgery"})
    return c


def physician(lang, with_clinic=True):
    name, prefix, title = DOCTOR.get(lang, DOCTOR['en'])
    p = {"@type": "Physician", "name": name, "alternateName": ["Kim Sang-ho", "김상호"] if lang != 'en' else ["김상호"],
         "jobTitle": title, "medicalSpecialty": "PlasticSurgery",
         "hasCredential": credential(lang), "image": f"{SITE}/images/about/doctor-1.jpg"}
    if prefix:
        p["honorificPrefix"] = prefix
    if with_clinic:
        p["worksFor"] = clinic(lang)
    return p


def procedure(lang, page, name, description, url):
    part = page.split('/')[0]
    pr = {"@type": "MedicalProcedure", "name": name, "description": description, "url": url,
          "procedureType": "https://schema.org/SurgicalProcedure"}
    if part in BODY:
        pr["bodyLocation"] = BODY[part].get(lang, BODY[part]['en'])
    return pr


def page_ld(lang, page, t, url):
    """시술 페이지 MedicalWebPage + FAQPage"""
    return {"@context": "https://schema.org", "@graph": [
        {"@type": "MedicalWebPage", "name": t['seo']['title'], "description": t['seo']['description'], "url": url, "inLanguage": lang,
         "about": procedure(lang, page, t['seo']['h1'], t['seo']['description'], url),
         "mainEntity": procedure(lang, page, t['seo']['h1'], t['seo']['description'], url),
         "author": physician(lang), "publisher": clinic(lang),
         "medicalAudience": {"@type": "MedicalAudience", "audienceType": "Patient"}},
        {"@type": "BreadcrumbList", "itemListElement": [
            {"@type": "ListItem", "position": 1, "name": HOME_NAME.get(lang, "Home"), "item": f"{SITE}/{lang}/"},
            {"@type": "ListItem", "position": 2, "name": t['seo']['h1'], "item": url}]},
        {"@type": "FAQPage", "mainEntity": [{"@type": "Question", "name": q['q'], "acceptedAnswer": {"@type": "Answer", "text": q['a']}} for q in t['faq']]}]}


# ── 이미 만들어진 페이지 고치기 ──
if __name__ == '__main__':
    import json, os, re
    root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    pat = re.compile(r'(<script type="application/ld\+json">\s*)(.*?)(\s*</script>)', re.S)
    for lang in ('en', 'ja', 'zh'):
        procs = []
        for dp, ds, fs in os.walk(os.path.join(root, lang)):
            if 'index.html' not in fs or os.path.normpath(dp) == os.path.join(root, lang):
                continue
            p = os.path.join(dp, 'index.html')
            page = os.path.relpath(dp, os.path.join(root, lang)).replace('\\', '/')
            b = open(p, 'rb').read(); bom = b.startswith(b'\xef\xbb\xbf'); s = b.decode('utf-8-sig')
            def fix(m):
                d = json.loads(m.group(2))
                g = d.get('@graph') if isinstance(d, dict) else None
                if not g or g[0].get('@type') != 'MedicalWebPage':
                    return m.group(0)
                w = g[0]
                h1 = w['about']['name']
                pr = procedure(lang, page, h1, w['description'], w['url'])
                w['about'] = pr; w['mainEntity'] = pr
                w['author'] = physician(lang); w['publisher'] = clinic(lang)
                w['medicalAudience'] = {"@type": "MedicalAudience", "audienceType": "Patient"}
                procs.append({"@type": "MedicalProcedure", "name": h1, "url": w['url']})
                return m.group(1) + json.dumps(d, ensure_ascii=False, indent=2) + m.group(3)
            s2 = pat.sub(fix, s, count=1)
            if s2 != s:
                open(p, 'wb').write((b'\xef\xbb\xbf' if bom else b'') + s2.encode('utf-8'))
        # 홈: MedicalClinic + 의사 + 시술 목록
        p = os.path.join(root, lang, 'index.html')
        b = open(p, 'rb').read(); bom = b.startswith(b'\xef\xbb\xbf'); s = b.decode('utf-8-sig')
        def fixhome(m):
            d = json.loads(m.group(2))
            if not isinstance(d, dict) or d.get('@type') not in ('MedicalBusiness', 'MedicalClinic'):
                return m.group(0)
            d['@type'] = 'MedicalClinic'
            d.setdefault('geo', {"@type": "GeoCoordinates", "latitude": 37.5241, "longitude": 127.0287})
            d.setdefault('openingHoursSpecification', [
                {"@type": "OpeningHoursSpecification", "dayOfWeek": ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"], "opens": "09:00", "closes": "18:00"},
                {"@type": "OpeningHoursSpecification", "dayOfWeek": "Saturday", "opens": "09:00", "closes": "16:00"}])
            d['medicalSpecialty'] = 'PlasticSurgery'
            d['physician'] = physician(lang, with_clinic=False)
            d['founder'] = physician(lang, with_clinic=False)
            d['availableService'] = sorted(procs, key=lambda x: x['url'])
            d['image'] = f"{SITE}/images/about/interior/01-lobby.webp"
            return m.group(1) + json.dumps(d, ensure_ascii=False, indent=2) + m.group(3)
        s2 = pat.sub(fixhome, s, count=1)
        if s2 != s:
            open(p, 'wb').write((b'\xef\xbb\xbf' if bom else b'') + s2.encode('utf-8'))
        print(lang, 'pages', len(procs))
