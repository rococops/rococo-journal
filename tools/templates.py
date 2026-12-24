"""상세/목록 페이지 HTML 템플릿. {root}는 사이트 루트까지의 상대경로(예: '../../' 또는 '../../../')."""

NAV_HTML = """<nav class="gnb" id="gnb">
      <div class="gnb-header">
        <span class="gnb-title">Menu</span>
        <button class="gnb-close" id="gnbClose" aria-label="메뉴 닫기">&#x2715;</button>
      </div>
      <ul>
        <li class="has-sub {active_cheekbone}"><a href="{root}cheekbone/">광대성형</a>
          <ul class="sub-menu">
            <li><a href="{root}cheekbone/quick/">15분 광대축소술</a></li>
            <li><a href="{root}cheekbone/fat-graft/">심부볼·관자 지방이식</a></li>
            <li><a href="{root}cheekbone/liposuction/">광대라인 지방흡입</a></li>
            <li><a href="{root}cheekbone/rear/">뒷광대축소술</a></li>
            <li><a href="{root}cheekbone/revision/">광대 재수술</a></li>
          </ul>
        </li>
        <li class="has-sub {active_nose}"><a href="{root}nose/">코성형</a>
          <ul class="sub-menu">
            <li><a href="{root}nose/column/">진료단상</a></li>
            <li><a href="{root}nose/revision/">코재수술</a></li>
            <li><a href="{root}nose/rib-cartilage/">늑연골 명품코성형</a></li>
            <li><a href="{root}nose/septal/">비중격연골 코성형</a></li>
            <li><a href="{root}nose/scarless/">흉터없는 코성형</a></li>
            <li><a href="{root}nose/hump/">매부리코</a></li>
            <li><a href="{root}nose/bulbous/">복코</a></li>
            <li><a href="{root}nose/osteotomy/">절골술</a></li>
            <li><a href="{root}nose/long/">긴코</a></li>
            <li><a href="{root}nose/columella/">비주성형</a></li>
            <li><a href="{root}nose/cat/">비순각 고양이 입매교정</a></li>
            <li><a href="{root}nose/male/">남자의 코성형</a></li>
            <li><a href="{root}nose/rhinitis/">비염수술</a></li>
          </ul>
        </li>
        <li class="has-sub {active_nostril}"><a href="{root}nostril/">콧구멍성형</a>
          <ul class="sub-menu">
            <li><a href="{root}nostril/alar-lowering/">비공내리기</a></li>
            <li><a href="{root}nostril/alar-raising/">콧날개올리기</a></li>
            <li><a href="{root}nostril/v-shape/">V형 콧구멍교정</a></li>
            <li><a href="{root}nostril/reduction/">콧구멍축소술</a></li>
            <li><a href="{root}nostril/alar-base/">콧볼축소술</a></li>
          </ul>
        </li>
        <li class="has-sub {active_forehead}"><a href="{root}forehead/">이마성형</a>
          <ul class="sub-menu">
            <li><a href="{root}forehead/endoscopic/">내시경 이마거상술</a></li>
            <li><a href="{root}forehead/reduction/">이마축소술</a></li>
          </ul>
        </li>
        <li class="has-sub {active_eye}"><a href="{root}eye/">눈성형</a>
          <ul class="sub-menu">
            <li><a href="{root}eye/correction/">눈매교정술</a></li>
            <li><a href="{root}eye/incision/">트임성형</a></li>
            <li><a href="{root}eye/double/">쌍커풀 자연유착법</a></li>
            <li><a href="{root}eye/lower-fat/">눈밑지방 재배치</a></li>
            <li><a href="{root}eye/fat-graft/">꺼진눈 지방이식</a></li>
            <li><a href="{root}eye/brow-lift/">눈썹하거상술</a></li>
          </ul>
        </li>
        <li class="has-sub {active_anti_aging}"><a href="{root}anti-aging/">동안성형</a>
          <ul class="sub-menu">
            <li><a href="{root}anti-aging/chin/">무턱성형</a></li>
            <li><a href="{root}anti-aging/fat-graft/">미세지방이식</a></li>
            <li><a href="{root}anti-aging/blepharoplasty/">상·하안검성형</a></li>
            <li><a href="{root}anti-aging/lifting/">엘라스티꿈 실리프팅</a></li>
            <li><a href="{root}anti-aging/filler-botox/">필러·보톡스</a></li>
          </ul>
        </li>
        <li class="has-sub"><a href="{root}about/">About</a>
          <ul class="sub-menu">
            <li><a href="{root}about/">로코코 소개</a></li>
            <li><a href="{root}about/philosophy/">철학과 강점</a></li>
            <li><a href="{root}about/location/">오시는 길·진료시간</a></li>
          </ul>
        </li>
        <li><a href="{root}counsel/">상담·예약</a></li>
        <li><a href="{root}cases/" class="btn-consult">전후사진</a></li>
      </ul>
    </nav>"""

HEADER_HTML = """<header class="site-header" id="header">
  <div class="header-inner">
    <a href="{root}" class="logo">
      <span class="logo-main">ROCOCO</span>
      <span class="logo-sub">Journal</span>
    </a>
    <button class="nav-toggle" id="navToggle" aria-label="메뉴 열기">
      <span></span><span></span><span></span>
    </button>
    {nav}
  </div>
</header>"""

FOOTER_HTML = """<footer class="site-footer">
  <div class="container">
    <div class="footer-grid">
      <div class="footer-info">
        <p class="footer-logo">ROCOCO <em>Journal</em></p>
        <p>로코코성형외과의원</p>
        <p>서울특별시 강남구 논현로 842 (신사동 599) 압구정빌딩 3층</p>
        <p>강남 · 강남구 압구정 · 강남 압구정역 3번 출구</p>
        <p>주변 역: 압구정역 · 신사역 · 논현역 · 신논현역 · 강남역</p>
        <p>대표원장 김상호 · 02-2135-2702</p>
        <p>사업자등록번호 211-09-48591</p>
      </div>
      <div class="footer-hours">
        <p class="footer-title">진료시간</p>
        <p>월~금 — 09:00 ~ 18:00</p>
        <p>토 — 09:00 ~ 16:00</p>
        <p>일·공휴일 휴진</p>
      </div>
      <div class="footer-links">
        <p class="footer-title">바로가기</p>
        <div class="footer-social">
          <a href="https://blog.naver.com/rococo2015" target="_blank" rel="noopener" aria-label="블로그">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"></path><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4Z"></path></svg>
          </a>
          <a href="https://www.youtube.com/channel/UCTljLxXSlZjMo--f9FmDx5g" target="_blank" rel="noopener" aria-label="유튜브">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22.54 6.42a2.78 2.78 0 0 0-1.94-2C18.88 4 12 4 12 4s-6.88 0-8.6.46a2.78 2.78 0 0 0-1.94 2A29 29 0 0 0 1 11.75a29 29 0 0 0 .46 5.33A2.78 2.78 0 0 0 3.4 19c1.72.46 8.6.46 8.6.46s6.88 0 8.6-.46a2.78 2.78 0 0 0 1.94-2 29 29 0 0 0 .46-5.25 29 29 0 0 0-.46-5.33z"></path><polygon points="9.75 15.02 15.5 11.75 9.75 8.48 9.75 15.02"></polygon></svg>
          </a>
          <a href="https://www.instagram.com/rococo_clinic/" target="_blank" rel="noopener" aria-label="인스타그램">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="2" width="20" height="20" rx="5" ry="5"></rect><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"></path><line x1="17.5" y1="6.5" x2="17.5" y2="6.5"></line></svg>
          </a>
        </div>
        <a href="https://rococops.com" target="_blank">기존 홈페이지</a>
        <a href="{root}nose/revision/">코재수술</a>
        <a href="{root}nose/rib-cartilage/">자가늑연골 코성형</a>
        <a href="{root}counsel/">온라인 상담</a>
        <a href="{root}cases/">전후사진</a>
        <a href="{root}about/">About 로코코</a>
      </div>
    </div>
    <div class="footer-bottom">
      <p>© 2025 Rococo Plastic Surgery. All rights reserved.</p>
      <a href="https://rococops.com/htm/intro_notice.php?cate=private" target="_blank">개인정보취급방침</a>
    </div>
  </div>
</footer>
<script src="{root}js/main.js"></script>
<a href="https://pf.kakao.com/_xdBpRl" target="_blank" rel="noopener" class="kakao-float">
  <svg width="28" height="28" viewBox="0 0 28 28" fill="none" xmlns="http://www.w3.org/2000/svg">
    <ellipse cx="14" cy="13" rx="12" ry="10" fill="#3C1E1E"/>
    <path d="M10.5 10.5c0-1.1.9-2 2-2h3c1.1 0 2 .9 2 2v2a2 2 0 01-2 2h-.8l-1.7 2.2v-2.2h-.5a2 2 0 01-2-2v-2z" fill="#FEE500"/>
  </svg>
  카카오톡 상담 문의
</a>
</body>
</html>"""

CTA_SECTION_HTML = """<!-- 하단 CTA -->
<section class="cta-section">
  <div class="container">
    <div class="cta-grid">
      <a href="{root}cases/" class="cta-card">
        <div class="cta-card-inner">
          <span class="cta-label">{cat_name} 전후사진</span>
          <h3 class="cta-title">실제 수술 결과를<br>직접 확인하세요</h3>
          <p class="cta-desc">로코코에서 진행한 실제 케이스 사진을 확인하세요</p>
          <span class="cta-btn">전후사진 보기 →</span>
        </div>
      </a>
      <a href="{root}counsel/?from={cat_name}" class="cta-card">
        <div class="cta-card-inner">
          <span class="cta-label">온라인 상담</span>
          <h3 class="cta-title">궁금한 점을<br>직접 물어보세요</h3>
          <p class="cta-desc">김상호 원장이 직접 답변해 드립니다</p>
          <span class="cta-btn">상담 신청하기 →</span>
        </div>
      </a>
    </div>
  </div>
</section>"""


ORIGIN_LINK_CARD = """        <div class="sidebar-card">
          <p class="sidebar-title">원본 글 보기</p>
          <p class="sidebar-desc">로코코성형외과 블로그에서 이 글의 원본을 확인할 수 있습니다</p>
          <a href="{origin_url}" class="sidebar-btn" target="_blank" rel="noopener">원문 보러가기 →</a>
        </div>
"""


DETAIL_PAGE = """<!DOCTYPE html>
<html lang="ko">
<head>
<!-- Google tag (gtag.js) -->
<script async src="https://www.googletagmanager.com/gtag/js?id=G-0Y6WHB6J6X"></script>
<script>
  window.dataLayer = window.dataLayer || [];
  function gtag(){{dataLayer.push(arguments);}}
  gtag('js', new Date());
  gtag('config', 'G-0Y6WHB6J6X');
</script>
<script>
fetch('https://rococo-journal-api.vercel.app/api/track', {{
  method: 'POST',
  headers: {{'Content-Type': 'application/json'}},
  body: JSON.stringify({{path: location.pathname, referrer: document.referrer}})
}}).catch(function(){{}});
</script>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>{meta_title}</title>
<meta name="description" content="{description}">
<meta property="og:title" content="{meta_title}">
<meta property="og:description" content="{description}">
<meta property="og:image" content="{og_image}">
<meta name="twitter:card" content="summary_large_image">
<meta property="og:url" content="{og_url}">
<meta property="og:type" content="article">
<meta property="og:site_name" content="로코코성형외과 저널">
<link rel="canonical" href="{canonical_url}">
<link rel="alternate" hreflang="ko" href="{canonical_url}">
<link rel="alternate" hreflang="x-default" href="{canonical_url}">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/favicon.svg">
<script type="application/ld+json">
[
{{
  "@context": "https://schema.org",
  "@type": "MedicalWebPage",
  "headline": "{title_json}",
  "description": "{description_json}",
  "url": "{og_url}",
  "image": "{og_image}",
  "datePublished": "{date}",
  "dateModified": "{date}",
  "inLanguage": "ko-KR",
  "author": {{
    "@type": "Physician",
    "name": "김상호",
    "honorificPrefix": "원장",
    "medicalSpecialty": "PlasticSurgery",
    "hasCredential": {{"@type": "EducationalOccupationalCredential", "name": "성형외과 전문의", "credentialCategory": "성형외과 전문의"}},
    "worksFor": {{
      "@type": "MedicalBusiness",
      "name": "로코코성형외과",
      "url": "https://journal.rococops.com"
    }}
  }},
  "publisher": {{
    "@type": "MedicalBusiness",
    "name": "로코코성형외과",
    "url": "https://journal.rococops.com",
    "logo": {{
      "@type": "ImageObject",
      "url": "https://rococops.com/img/logo.png"
    }}
  }},
  "medicalAudience": {{"@type": "MedicalAudience", "audienceType": "Patient"}},
  "specialty": "Plastic Surgery",
  "about": {{
    "@type": "MedicalProcedure",
    "name": "{sub_name_json}"
  }},
  "speakable": {{
    "@type": "SpeakableSpecification",
    "cssSelector": [".tldr-box", ".article-summary"]
  }}
}},
{{
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  "itemListElement": [
    {{"@type": "ListItem", "position": 1, "name": "홈", "item": "https://journal.rococops.com/"}},
    {{"@type": "ListItem", "position": 2, "name": "{cat_name_json}", "item": "https://journal.rococops.com/{cat_path}/"}},
    {{"@type": "ListItem", "position": 3, "name": "{sub_name_json}", "item": "https://journal.rococops.com/{cat_path}/{sub_dir}/"}},
    {{"@type": "ListItem", "position": 4, "name": "{title_json}", "item": "{og_url}"}}
  ]
}}
]
</script>
<link href="https://cdn.jsdelivr.net/gh/moonspam/NanumSquare@2.0/nanumsquare.css" rel="stylesheet">
<link rel="stylesheet" href="{root}css/style.css">
</head>
<body>

<div class="gnb-overlay" id="gnbOverlay"></div>
{header}

<!-- 아티클 히어로 -->
<section class="article-hero">
  <div class="container">
    <div class="article-breadcrumb">
      <a href="{root}">홈</a>
      <span>›</span>
      <a href="{root}{cat_path}/">{cat_name}</a>
      <span>›</span>
      <a href="{list_root}">{sub_name}</a>
      <span>›</span>
      <span>{title_short}</span>
    </div>
    <div class="article-hero-inner">
      <div class="article-hero-text">
        <span class="eyebrow">{sub_name_en}</span>
        <h1 class="article-title">{title}</h1>
        <p class="article-summary">{description}</p>
        <div class="article-meta">
          <span class="meta-author">김상호 원장</span>
          <span class="dot">·</span>
          <span class="meta-cat">{sub_name}</span>
          <span class="dot">·</span>
          <span class="meta-clinic">로코코성형외과</span>
        </div>
      </div>
      <div class="article-hero-img">
        <img src="{hero_image}" alt="{img_alt}" loading="eager">
      </div>
    </div>
  </div>
</section>

<!-- 아티클 본문 -->
<article class="article-body">
  <div class="container">
    <div class="article-layout">
      <div class="article-content">
        <div class="translate-notice">
          <span>🌐</span>
          <span>This article is written in Korean. Your browser can translate it automatically — in Chrome, tap the translate icon in the address bar.</span>
        </div>
        <div class="tldr-box">
          <p class="tldr-label">요약</p>
          <p>{description}</p>
        </div>
        {content}

        <!-- 상담 인라인 CTA -->
        <div class="inline-cta">
          <p class="inline-cta-text">{sub_name}에 대해 더 궁금한 점이 있으신가요?</p>
          <a href="{root}counsel/?from={sub_name}" class="inline-cta-btn">김상호 원장에게 직접 상담하기 →</a>
        </div>
      </div>

      <!-- 사이드바 -->
      <aside class="article-sidebar">
        <div class="sidebar-card">
          <p class="sidebar-title">전후사진 보기</p>
          <p class="sidebar-desc">로코코에서 수술하신 분들의 실제 케이스를 확인하세요</p>
          <a href="{root}cases/" class="sidebar-btn">전후사진 열람 →</a>
        </div>
        <div class="sidebar-card sidebar-nose-links">
          <p class="sidebar-title">코재수술·늑연골 코성형</p>
          <a href="{root}nose/revision/" class="related-link">코재수술 안내 →</a>
          <a href="{root}nose/rib-cartilage/" class="related-link">자가늑연골 코성형 안내 →</a>
        </div>
        <div class="sidebar-card">
          <p class="sidebar-title">온라인 상담</p>
          <p class="sidebar-desc">02-2135-2702<br>월~금 09:00~18:00<br>토 09:00~16:00<br>일·공휴일 휴진</p>
          <a href="{root}counsel/?from={sub_name}" class="sidebar-btn">상담 신청하기 →</a>
        </div>
        <div class="sidebar-related">
          <p class="sidebar-title">{sub_name} 다른 글</p>
          <a href="{list_root}" class="related-link">{sub_name} 목록 보기 →</a>
        </div>
{origin_link_card}      </aside>
    </div>
  </div>
</article>

{cta_section}

{footer}
"""


LIST_PAGE = """<!DOCTYPE html>
<html lang="ko">
<head>
<!-- Google tag (gtag.js) -->
<script async src="https://www.googletagmanager.com/gtag/js?id=G-0Y6WHB6J6X"></script>
<script>
  window.dataLayer = window.dataLayer || [];
  function gtag(){{dataLayer.push(arguments);}}
  gtag('js', new Date());
  gtag('config', 'G-0Y6WHB6J6X');
</script>
<script>
fetch('https://rococo-journal-api.vercel.app/api/track', {{
  method: 'POST',
  headers: {{'Content-Type': 'application/json'}},
  body: JSON.stringify({{path: location.pathname, referrer: document.referrer}})
}}).catch(function(){{}});
</script>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>{sub_name} | 로코코성형외과 저널</title>
<meta name="description" content="{description}">
<meta property="og:title" content="{sub_name} | 로코코성형외과 저널">
<meta property="og:description" content="{description}">
<meta property="og:image" content="{og_image}">
<meta name="twitter:card" content="summary_large_image">
<meta property="og:url" content="{og_url}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="로코코성형외과 저널">
<link rel="canonical" href="{og_url}">
<link rel="alternate" hreflang="ko" href="{og_url}">
<link rel="alternate" hreflang="x-default" href="{og_url}">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/favicon.svg">
<link href="https://cdn.jsdelivr.net/gh/moonspam/NanumSquare@2.0/nanumsquare.css" rel="stylesheet">
<link rel="stylesheet" href="{root}css/style.css">
</head>
<body>

<div class="gnb-overlay" id="gnbOverlay"></div>
{header}

<!-- 아티클 히어로 -->
<section class="article-hero">
  <div class="container">
    <div class="article-breadcrumb">
      <a href="{root}">홈</a>
      <span>›</span>
      <a href="{root}{cat_path}/">{cat_name}</a>
      <span>›</span>
      <span>{sub_name}</span>
    </div>
    <div class="article-hero-inner">
      <div class="article-hero-text">
        <span class="eyebrow">{sub_name_en}</span>
        <h1 class="article-title">{sub_name}</h1>
        <p class="article-summary">{description}</p>
        <div class="article-meta">
          <span class="meta-author">김상호 원장</span>
          <span class="dot">·</span>
          <span class="meta-cat">{cat_name}</span>
          <span class="dot">·</span>
          <span class="meta-clinic">로코코성형외과</span>
        </div>
      </div>
      <div class="article-hero-img">
        <img src="{hero_src}" alt="{sub_name}" loading="eager">
      </div>
    </div>
  </div>
</section>

<!-- 글 목록 -->
<section class="section">
  <div class="container">
    <div class="section-head">
      <h2 class="section-label">{sub_name} 케이스 ({count}개)</h2>
      <div class="sort-toggle">
        <button type="button" class="sort-btn active" data-sort="date">최신순</button>
        <button type="button" class="sort-btn" data-sort="views">조회수순</button>
      </div>
    </div>
    <div class="card-grid" id="case-grid">
{cards}
    </div>
  </div>
</section>

{cta_section}

{footer}

""" + "{sort_script}"


SORT_SCRIPT_HTML = """<script>
(function() {
  var grid = document.getElementById('case-grid');
  var buttons = document.querySelectorAll('.sort-btn');
  if (!grid || !buttons.length) return;
  var cards = Array.prototype.slice.call(grid.children);

  buttons.forEach(function(btn) {
    btn.addEventListener('click', function() {
      var key = btn.getAttribute('data-sort');
      buttons.forEach(function(b) { b.classList.remove('active'); });
      btn.classList.add('active');

      var sorted = cards.slice().sort(function(a, b) {
        if (key === 'views') {
          return Number(b.dataset.views || 0) - Number(a.dataset.views || 0);
        }
        return (b.dataset.date || '').localeCompare(a.dataset.date || '');
      });
      sorted.forEach(function(card) { grid.appendChild(card); });
    });
  });
})();
</script>
"""


CASES_LOCK_SCRIPT_HTML = """<script>
// 전체 케이스 잠금: 로그인 전에는 앞쪽 12개만 보이고 나머지는 썸네일을 흐리게 가림
(function() {
  var FREE_COUNT = 12;
  var grid = document.getElementById('case-grid');
  if (!grid) return;
  var ok = false;
  try {
    var t = localStorage.getItem('rococo_member_token');
    if (t) {
      var payload = JSON.parse(atob(t.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
      if (payload.exp && Date.now() < payload.exp * 1000) ok = true;
      else localStorage.removeItem('rococo_member_token');
    }
  } catch (e) {}
  if (ok) return;

  var returnQ = '?return=' + encodeURIComponent(location.pathname);
  var loginUrl = '../member/login/' + returnQ;

  // 안내 박스: 목록 바로 위
  var notice = document.createElement('div');
  notice.className = 'paywall-notice cases-notice';
  notice.innerHTML = '<p class="paywall-title">전후사진은 회원에게 전체 공개됩니다</p>'
    + '<p class="paywall-desc">앞쪽 ' + FREE_COUNT + '개 케이스는 누구나 볼 수 있습니다.<br>로그인하면 모든 케이스를 볼 수 있습니다.</p>'
    + '<a class="paywall-btn" href="' + loginUrl + '">카카오·네이버로 로그인하고 전체 보기</a>';
  grid.parentNode.insertBefore(notice, grid);

  // 정렬이 바뀔 때마다 앞쪽 N개만 풀어 둠
  function applyLock() {
    Array.prototype.forEach.call(grid.children, function(card, i) {
      card.classList.toggle('is-locked', i >= FREE_COUNT);
    });
  }
  applyLock();
  document.querySelectorAll('.sort-btn').forEach(function(btn) {
    btn.addEventListener('click', applyLock);
  });

  // 잠긴 카드를 누르면 로그인 페이지로
  grid.addEventListener('click', function(e) {
    var card = e.target.closest ? e.target.closest('.card.is-locked') : null;
    if (!card) return;
    e.preventDefault();
    location.href = loginUrl;
  });
})();
</script>
"""


ALL_CASES_PAGE = """<!DOCTYPE html>
<html lang="ko">
<head>
<!-- Google tag (gtag.js) -->
<script async src="https://www.googletagmanager.com/gtag/js?id=G-0Y6WHB6J6X"></script>
<script>
  window.dataLayer = window.dataLayer || [];
  function gtag(){{dataLayer.push(arguments);}}
  gtag('js', new Date());
  gtag('config', 'G-0Y6WHB6J6X');
</script>
<script>
fetch('https://rococo-journal-api.vercel.app/api/track', {{
  method: 'POST',
  headers: {{'Content-Type': 'application/json'}},
  body: JSON.stringify({{path: location.pathname, referrer: document.referrer}})
}}).catch(function(){{}});
</script>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>전체 케이스 | 로코코성형외과 저널</title>
<meta name="description" content="{description}">
<meta property="og:title" content="전체 케이스 | 로코코성형외과 저널">
<meta property="og:description" content="{description}">
<meta property="og:image" content="{og_image}">
<meta name="twitter:card" content="summary_large_image">
<meta property="og:url" content="{og_url}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="로코코성형외과 저널">
<link rel="canonical" href="{og_url}">
<link rel="alternate" hreflang="ko" href="{og_url}">
<link rel="alternate" hreflang="x-default" href="{og_url}">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/favicon.svg">
<link href="https://cdn.jsdelivr.net/gh/moonspam/NanumSquare@2.0/nanumsquare.css" rel="stylesheet">
<link rel="stylesheet" href="{root}css/style.css">
</head>
<body>

<div class="gnb-overlay" id="gnbOverlay"></div>
{header}

<!-- 아티클 히어로 -->
<section class="article-hero">
  <div class="container">
    <div class="article-breadcrumb">
      <a href="{root}">홈</a>
      <span>›</span>
      <span>전체 케이스</span>
    </div>
    <div class="article-hero-inner">
      <div class="article-hero-text">
        <span class="eyebrow">ALL CASES</span>
        <h1 class="article-title">전체 케이스</h1>
        <p class="article-summary">{description}</p>
        <div class="article-meta">
          <span class="meta-author">김상호 원장</span>
          <span class="dot">·</span>
          <span class="meta-clinic">로코코성형외과</span>
        </div>
      </div>
      <div class="article-hero-img">
        <img src="{hero_src}" alt="전체 케이스" loading="eager">
      </div>
    </div>
  </div>
</section>

<!-- 글 목록 -->
<section class="section">
  <div class="container">
    <div class="section-head">
      <h2 class="section-label">전체 케이스 ({count}개)</h2>
      <div class="sort-toggle">
        <button type="button" class="sort-btn active" data-sort="date">최신순</button>
        <button type="button" class="sort-btn" data-sort="views">조회수순</button>
      </div>
    </div>
    <div class="card-grid" id="case-grid">
{cards}
    </div>
  </div>
</section>

{footer}

{sort_script}"""


CARD_HTML = """      <a href="{num}/" class="card" data-date="{date}" data-views="{views}">
        <div class="card-img">
          <img src="{img}" alt="{title}" loading="lazy">
          <span class="card-tag">{sub_name}</span>
        </div>
        <div class="card-body">
          <p class="card-title">{title}</p>
          <p class="card-desc">{desc}</p>
        </div>
      </a>"""

# 전후사진 모음(cases/) 부위별 탭·세부 칩 (2026-12-04 대표). format() 밖에서 이어 붙이므로 중괄호 그대로 씀
CASES_FILTER_HTML = r"""<style>
/* 전후사진 모음 부위별 탭(2026-12-04 대표: 카테고리가 없어 보기 불편함) — style.css는 건드리지 않고 이 페이지에만 둠 */
.case-tabs { margin: -0.5rem 0 1.5rem; }
.case-tab-row, .case-chip-row { display: flex; gap: 0.5rem; overflow-x: auto; -webkit-overflow-scrolling: touch; scrollbar-width: none; padding-bottom: 2px; }
.case-tab-row::-webkit-scrollbar, .case-chip-row::-webkit-scrollbar { display: none; }
.case-chip-row { margin-top: 0.75rem; }
.case-tab, .case-chip { flex: 0 0 auto; white-space: nowrap; cursor: pointer; font-family: inherit; border-radius: 999px; transition: var(--transition, .2s ease); }
.case-tab { font-size: 14px; font-weight: 700; padding: 0.55rem 1.1rem; border: 1px solid var(--gray-200, #dedede); background: var(--white, #fff); color: var(--gray-600, #555); }
.case-tab:hover { border-color: var(--gray-400, #999); color: var(--black, #111); }
.case-tab.active { background: var(--black, #111); border-color: var(--black, #111); color: var(--white, #fff); }
.case-chip { font-size: 12px; font-weight: 600; padding: 0.35rem 0.8rem; border: 1px solid var(--gray-200, #dedede); background: var(--gray-50, #f8f8f6); color: var(--gray-600, #555); }
.case-chip:hover { color: var(--black, #111); }
.case-chip.active { border-color: var(--accent, #b8956a); background: var(--white, #fff); color: var(--accent, #b8956a); }
.case-tab small, .case-chip small { font-weight: 400; opacity: .7; margin-left: 3px; }
.card.case-hide { display: none !important; }
@media (max-width: 768px) { .case-tab { font-size: 13px; padding: 0.5rem 0.95rem; min-height: 38px; } .case-chip { min-height: 32px; } }
</style>
<script>
// 전후사진 모음 부위별 탭: 카드 링크 경로(../부위/세부/번호/)로 묶음을 나눔. 회원 로그인 후 목록이 바뀌어도 다시 적용됨
(function() {
  var GROUPS = [
    { key: 'nose', name: '코', test: function(c, s) { return c === 'nose' && s !== 'revision'; } },
    { key: 'revision', name: '코재수술', test: function(c, s) { return c === 'nose' && s === 'revision'; } },
    { key: 'nostril', name: '콧볼·콧구멍', test: function(c) { return c === 'nostril'; } },
    { key: 'cheekbone', name: '광대', test: function(c) { return c === 'cheekbone'; } },
    { key: 'eye', name: '눈', test: function(c) { return c === 'eye'; } },
    { key: 'forehead', name: '이마', test: function(c) { return c === 'forehead'; } },
    { key: 'anti-aging', name: '동안·리프팅', test: function(c) { return c === 'anti-aging'; } },
    { key: 'all', name: '전체', test: function() { return true; } }
  ];
  var SUBS = {
    'nose/septal': '비중격연골', 'nose/rib-cartilage': '자가늑연골', 'nose/hump': '매부리코', 'nose/bulbous': '복코',
    'nose/scarless': '비개방', 'nose/columella': '비주내리기·올리기', 'nose/rhinitis': '비염수술', 'nose/male': '남자 코성형',
    'nose/osteotomy': '코 절골술', 'nose/cat': '고양이 수술', 'nose/long': '긴 코', 'nose/revision': '코재수술',
    'nostril/alar-lowering': '비공내리기', 'nostril/alar-raising': '콧날개올리기', 'nostril/alar-base': '콧볼축소',
    'nostril/reduction': '콧구멍축소', 'nostril/v-shape': 'V형 콧구멍교정',
    'cheekbone/quick': '퀵광대', 'cheekbone/rear': '뒷광대축소', 'cheekbone/revision': '광대 재수술',
    'cheekbone/fat-graft': '관자·심부볼 지방이식', 'cheekbone/liposuction': '광대라인 지방흡입',
    'eye/incision': '트임', 'eye/correction': '눈매교정', 'eye/double': '쌍커풀(매몰)', 'eye/lower-fat': '눈밑지방 재배치',
    'eye/fat-graft': '꺼진눈 지방이식', 'eye/brow-lift': '눈썹하거상',
    'forehead/endoscopic': '내시경 이마거상', 'forehead/reduction': '이마축소',
    'anti-aging/chin': '무턱수술', 'anti-aging/fat-graft': '미세지방이식', 'anti-aging/blepharoplasty': '상·하안검',
    'anti-aging/filler-botox': '필러·보톡스', 'anti-aging/lifting': '실리프팅'
  };
  var state = { group: 'nose', sub: '' };
  var head = document.querySelector('.section-head');
  if (!head) return;
  var label = head.querySelector('.section-label');
  var box = document.createElement('div');
  box.className = 'case-tabs';
  box.innerHTML = '<div class="case-tab-row" role="tablist" aria-label="부위별 보기"></div><div class="case-chip-row" aria-label="세부 시술"></div>';
  head.parentNode.insertBefore(box, head.nextSibling);
  var tabRow = box.firstChild, chipRow = box.lastChild;

  function info(card) {
    var m = /\.\.\/([a-z-]+)\/([a-z0-9-]+)\//.exec(card.getAttribute('href') || '');
    return m ? { c: m[1], s: m[2], k: m[1] + '/' + m[2] } : null;
  }
  function cards() {
    var grid = document.getElementById('case-grid');
    return grid ? Array.prototype.slice.call(grid.querySelectorAll('.card')) : [];
  }
  function groupOf(key) { for (var i = 0; i < GROUPS.length; i++) if (GROUPS[i].key === key) return GROUPS[i]; return GROUPS[0]; }
  function btn(cls, text, n, on, click) {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = cls + (on ? ' active' : '');
    b.innerHTML = text + ' <small>' + n + '</small>';
    b.addEventListener('click', click);
    return b;
  }
  function render() {
    var list = cards(), g = groupOf(state.group), counts = {}, subCounts = {}, subOrder = [], shown = 0;
    GROUPS.forEach(function(x) { counts[x.key] = 0; });
    list.forEach(function(card) {
      var f = info(card);
      GROUPS.forEach(function(x) { if (!f ? x.key === 'all' : x.test(f.c, f.s)) counts[x.key]++; });
      var inGroup = f ? g.test(f.c, f.s) : g.key === 'all';
      if (inGroup && f) {
        if (!subCounts[f.k]) { subCounts[f.k] = 0; subOrder.push(f.k); }
        subCounts[f.k]++;
      }
      var show = inGroup && (!state.sub || (f && f.k === state.sub));
      card.classList.toggle('case-hide', !show);
      if (show) shown++;
    });
    tabRow.innerHTML = '';
    GROUPS.forEach(function(x) {
      if (!counts[x.key]) return;
      tabRow.appendChild(btn('case-tab', x.name, counts[x.key], x.key === g.key, function() {
        state.group = x.key; state.sub = '';
        if (history.replaceState) history.replaceState(null, '', x.key === 'nose' ? location.pathname : '#' + x.key);
        render();
      }));
    });
    chipRow.innerHTML = '';
    subOrder.sort(function(a, b) { return subCounts[b] - subCounts[a]; });
    if (subOrder.length > 1) {
      chipRow.appendChild(btn('case-chip', g.name + ' 전체', counts[g.key], !state.sub, function() { state.sub = ''; render(); }));
      subOrder.forEach(function(k) {
        chipRow.appendChild(btn('case-chip', SUBS[k] || k, subCounts[k], state.sub === k, function() { state.sub = k; render(); }));
      });
    }
    chipRow.style.display = subOrder.length > 1 ? '' : 'none';
    if (label) label.textContent = (g.key === 'all' ? '전체' : g.name) + ' 케이스 (' + shown + '개)';
  }
  var h = location.hash.slice(1);
  if (h && GROUPS.some(function(x) { return x.key === h; })) state.group = h;
  render();
  document.addEventListener('rococo-review-loaded', render);
})();
</script>
"""
