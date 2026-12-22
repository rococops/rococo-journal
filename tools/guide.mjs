// "성형 가이드" 섹션 — 원장님 케이스 글을 근거로 정리한 주제별 설명글.
// api/publish.js(발행/미리보기)와 로컬 재생성 스크립트가 함께 쓰는 순수 함수 모음.
//
// 저장 구조: guide/posts.json(목록 데이터) + guide/{slug}/index.html(글) + guide/index.html(목록)
import { navHtml } from './nav.mjs';
import { buildMetaDescription, paragraphsFromHtml } from './meta_desc.mjs';

export const GUIDE = {
  path: 'guide',
  name: '성형 가이드',
  nameEn: 'Plastic Surgery Guide',
  headline: '성형 가이드',
  intro: '김상호 원장의 실제 수술 케이스를 바탕으로, 환자분들이 가장 많이 궁금해하시는 재수술·코·광대·눈 수술 이야기를 주제별로 정리했습니다.',
  listTitle: '성형 가이드 — 구축코·코재수술·광대축소 궁금증 정리 | 로코코성형외과 김상호 원장',
  listDescription: '구축코, 코재수술, 비공내리기, 퀵광대 등 환자분들이 자주 검색하는 성형 주제를 김상호 원장의 실제 케이스를 바탕으로 정리한 가이드입니다.',
};
export const SITE_BASE = 'https://journal.rococops.com';
const DEFAULT_IMAGE = 'images/thumbnails/2-2.jpg';
const BRAND_FULL = '로코코성형외과 김상호 원장';
const BRAND_SHORT = '로코코성형외과';
const MAX_TITLE = 60;

export function esc(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
const jsonStr = (s) => String(s == null ? '' : s).replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\n/g, ' ');

// 이미지 주소는 우리 사이트 경로 또는 https만 허용 (javascript: 등 차단)
function safeUrl(u) {
  u = String(u || '').trim();
  return (/^https:\/\//i.test(u) || u.startsWith('/')) ? u : '';
}

function inline(s) {
  return esc(s).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
}

// 본문 문법(원장님이 초안함에서 편집하는 형식):
//   ## 소제목 / ### 작은 소제목 / - 목록 / 빈 줄로 문단 구분 / **굵게**
//   [[img:주소|사진 설명]]  ← 사진 자리
//   > 로 시작하는 줄 묶음 ← "핵심 정리" 박스 (안에서 - 목록 사용 가능)
//   | 칸 | 칸 | 로 시작하는 줄 묶음 ← 비교표 (첫 줄이 머리글, |---| 줄은 무시)
function renderCallout(b) {
  const lines = b.split('\n').map(l => l.replace(/^>\s?/, ''));
  const html = [];
  let list = [];
  const flush = () => { if (list.length) { html.push('<ul>' + list.map(l => `<li>${inline(l)}</li>`).join('') + '</ul>'); list = []; } };
  for (const l of lines) {
    if (/^- /.test(l)) { list.push(l.slice(2)); continue; }
    flush();
    if (l.trim()) html.push(`<p>${inline(l)}</p>`);
  }
  flush();
  return `<div class="guide-callout">${html.join('')}</div>`;
}

function renderTable(b) {
  const rows = b.split('\n')
    .filter(l => !/^\|\s*:?-{2,}/.test(l))
    .map(l => l.replace(/^\||\|$/g, '').split('|').map(c => c.trim()));
  const [head, ...rest] = rows;
  return `<div class="guide-table-wrap"><table class="guide-table"><thead><tr>${head.map(c => `<th>${inline(c)}</th>`).join('')}</tr></thead>`
    + `<tbody>${rest.map(r => `<tr>${r.map(c => `<td>${inline(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
}

export function renderBody(text, altFallback = '') {
  const blocks = String(text || '').replace(/\r/g, '').split(/\n{2,}/).map(b => b.trim()).filter(Boolean);
  const out = [];
  for (const b of blocks) {
    const img = b.match(/^\[\[img:(.+?)(?:\|(.*?))?\]\]$/s);
    if (b.split('\n').every(l => /^>/.test(l))) {
      out.push(renderCallout(b));
    } else if (b.split('\n').every(l => /^\|.*\|$/.test(l.trim()))) {
      out.push(renderTable(b));
    } else if (img) {
      const url = safeUrl(img[1]);
      if (!url) continue;
      const cap = (img[2] || '').trim();
      out.push(`<figure class="guide-figure"><img src="${esc(url)}" alt="${esc(cap || altFallback)}" loading="lazy">${cap ? `<figcaption>${esc(cap)}</figcaption>` : ''}</figure>`);
    } else if (/^### /.test(b)) {
      out.push(`<h3>${inline(b.slice(4))}</h3>`);
    } else if (/^## /.test(b)) {
      out.push(`<h2>${inline(b.slice(3))}</h2>`);
    } else if (b.split('\n').every(l => /^- /.test(l))) {
      out.push('<ul>' + b.split('\n').map(l => `<li>${inline(l.slice(2))}</li>`).join('') + '</ul>');
    } else {
      out.push(`<p>${inline(b.replace(/\n/g, ' '))}</p>`);
    }
  }
  return out.join('\n        ');
}

export function firstImage(body) {
  const m = String(body || '').match(/\[\[img:(.+?)(?:\|.*?)?\]\]/s);
  return m ? safeUrl(m[1]) : '';
}

// 사진 없는 글의 대표 이미지: 키워드별 표지 (images/guide/covers/*.png)
const COVERS = [
  [/퀵광대/, 'quick-cheekbone'],
  [/광대/, 'cheekbone'],
  [/비공|콧구멍|콧날개/, 'alar'],
  [/늑연골/, 'rib-cartilage'],
  [/재수술|구축|보형물/, 'revision'],
];
// 가이드 글(키워드) → 시술 대표페이지 연결표. 위에서부터 먼저 맞는 것을 씀.
// 이 표 하나를 가이드 글(대표페이지 안내 박스), 대표페이지(관련 가이드), 홈이 함께 씀 (tools/guide_landing_map.mjs 로 내보냄)
export const LANDING_RULES = [
  [/퀵광대/, 'cheekbone/quick', '15분 광대축소술(퀵광대)'],
  [/뒷광대/, 'cheekbone/rear', '뒷광대축소술'],
  [/광대\s*재수술/, 'cheekbone/revision', '광대 재수술'],
  [/광대/, 'cheekbone/quick', '15분 광대축소술(퀵광대)'],
  [/콧날개올리기/, 'nostril/alar-raising', '콧날개올리기 수술'],
  [/콧볼/, 'nostril/alar-base', '콧볼축소술'],
  [/비공/, 'nostril/alar-lowering', '비공내리기 수술'],
  [/늑연골/, 'nose/rib-cartilage', '자가늑연골 코성형'],
  [/비중격/, 'nose/septal', '비중격연골 코성형'],
  [/복코/, 'nose/bulbous', '복코 수술'],
  [/매부리/, 'nose/hump', '매부리코 수술'],
  [/절골/, 'nose/osteotomy', '코 절골술'],
  [/흉터없는|비개방/, 'nose/scarless', '흉터없는 코성형'],
  [/남자/, 'nose/male', '남자 코성형'],
  [/비주/, 'nose/columella', '비주내리기·비주올리기 수술'],
  [/코재수술|구축코|재수술/, 'nose/revision', '코재수술'],
  [/눈매교정/, 'eye/correction', '눈매교정술'],
  [/쌍커풀|쌍꺼풀/, 'eye/double', '쌍커풀 자연유착법'],
  [/트임/, 'eye/incision', '트임성형'],
  [/이마/, 'forehead/endoscopic', '내시경 이마거상술'],
  [/무턱/, 'anti-aging/chin', '무턱수술'],
];
// post.keyword 로 대표페이지 찾기: { path, label } 또는 null
export function landingFor(post) {
  const kw = String((post && post.keyword) || '');
  const hit = LANDING_RULES.find(([re]) => re.test(kw));
  return hit ? { path: hit[1], label: hit[2] } : null;
}

export function coverFor(post) {
  const text = `${post.keyword || ''} ${post.tag || ''} ${post.title || ''}`;
  const hit = COVERS.find(([re]) => re.test(text));
  return `images/guide/covers/${hit ? hit[1] : 'nose'}.png`;
}

// 검색 결과용 제목: 사람이 읽는 H1과 별개로, 글마다 검색 키워드를 담은 <title>을 둘 수 있음
export function metaTitleOf(post) {
  const base = (post.metaTitle || post.title || '').trim();
  const full = `${base} | ${BRAND_FULL}`;
  return full.length > MAX_TITLE ? `${base} | ${BRAND_SHORT}` : full;
}

const FOOTER = (root) => `<footer class="site-footer">
  <div class="container">
    <div class="footer-grid">
      <div class="footer-info">
        <p class="footer-logo">ROCOCO <em>Journal</em></p>
        <p>로코코성형외과의원</p>
        <p>서울특별시 강남구 논현로 842 (신사동 599) 압구정빌딩 3층</p>
        <p>대표원장 김상호 · 02-2135-2702</p>
        <p>사업자등록번호 211-09-48591</p>
      </div>
      <div class="footer-hours">
        <p class="footer-title">진료시간</p>
        <p>월~금 — 09:00 ~ 18:00</p>
        <p>토 — 09:00 ~ 16:00</p><p>일·공휴일 휴진</p>
      </div>
      <div class="footer-links">
        <p class="footer-title">바로가기</p>
        <a href="https://rococops.com" target="_blank">기존 홈페이지</a>
        <a href="${root}nose/revision/">코재수술</a>
        <a href="${root}nose/rib-cartilage/">자가늑연골 코성형</a>
        <a href="${root}counsel/">상담·예약</a>
        <a href="${root}cases/">전후사진</a>
        <a href="${root}about/">About 로코코</a>
      </div>
    </div>
    <div class="footer-bottom"><p>© 2025 Rococo Plastic Surgery. All rights reserved.</p></div>
  </div>
</footer>
<script src="${root}js/main.js"></script>
<a href="https://pf.kakao.com/_xdBpRl" target="_blank" rel="noopener" class="kakao-float">
  <svg width="28" height="28" viewBox="0 0 28 28" fill="none" xmlns="http://www.w3.org/2000/svg">
    <ellipse cx="14" cy="13" rx="12" ry="10" fill="#3C1E1E"/>
    <path d="M10.5 10.5c0-1.1.9-2 2-2h3c1.1 0 2 .9 2 2v2a2 2 0 01-2 2h-.8l-1.7 2.2v-2.2h-.5a2 2 0 01-2-2v-2z" fill="#FEE500"/>
  </svg>
  카카오톡 상담 문의
</a>`;

function headTop(root, title, description, canonical, ogImage, ogType, schema, preview) {
  return `<!DOCTYPE html>
<html lang="ko">
<head>
${preview ? `<base href="${canonical}">\n` : ''}<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:image" content="${esc(ogImage)}">
<meta property="og:url" content="${canonical}">
<meta property="og:type" content="${ogType}">
<meta property="og:site_name" content="로코코성형외과 저널">
<link rel="canonical" href="${canonical}">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/favicon.svg">
<script type="application/ld+json">
${schema}
</script>
<link rel="alternate" type="application/rss+xml" title="로코코 저널 — 성형 가이드" href="https://journal.rococops.com/feed.xml">
<link rel="preconnect" href="https://cdn.jsdelivr.net" crossorigin>
<link href="https://cdn.jsdelivr.net/gh/moonspam/NanumSquare@2.0/nanumsquare.css" rel="stylesheet">
<link rel="stylesheet" href="${root}css/style.css">
${preview ? '' : TRACKING}</head>`;
}

// 방문 기록(관리자 통계·글별 조회수)과 구글 애널리틱스 — 다른 페이지와 같은 코드. 관리자 미리보기에서는 넣지 않음
const TRACKING = `<script async src="https://www.googletagmanager.com/gtag/js?id=G-0Y6WHB6J6X"></script>
<script>
  window.dataLayer = window.dataLayer || [];
  function gtag(){dataLayer.push(arguments);}
  gtag('js', new Date());
  gtag('config', 'G-0Y6WHB6J6X');
</script>
<script>
fetch('https://rococo-journal-api.vercel.app/api/track', {
  method: 'POST',
  headers: {'Content-Type': 'application/json'},
  body: JSON.stringify({path: location.pathname, referrer: document.referrer})
}).catch(function(){});
</script>
`;

const HEADER = (root, nav) => `<div class="gnb-overlay" id="gnbOverlay"></div>
<header class="site-header" id="header">
  <div class="header-inner">
    <a href="${root}" class="logo"><span class="logo-main">ROCOCO</span><span class="logo-sub">Journal</span></a>
    <button class="nav-toggle" id="navToggle" aria-label="메뉴 열기"><span></span><span></span><span></span></button>
    ${nav}
  </div>
</header>`;

// ── 글 페이지 ──
// post: { slug, title, metaTitle?, summary, keyword, tag, date, body, sources:[{title,url}] }
// others: 사이드바에 보여줄 다른 가이드 글 목록 / opts.preview: 미리보기용(<base> 삽입)
// FAQPage 스키마 시험(12/22 총괄 지시): 이 주소의 글에만 붙인다. 2주 비교 뒤 차이가 없으면 목록을 비운다
const FAQ_SCHEMA_SLUGS = new Set(['contracted-nose-tip-lifted-after-revision', 'tip-cartilage-showing-keep-height']);

// 본문의 '## 자주 묻는 질문' 칸에서 '### 질문' + 바로 아래 문단들을 뽑는다(다음 ##·### 전까지)
function faqFromBody(body) {
  const text = String(body || '').replace(/\r/g, '');
  const start = text.search(/^## 자주 묻는 질문\s*$/m);
  if (start < 0) return [];
  const rest = text.slice(start).split('\n').slice(1).join('\n');
  const end = rest.search(/^## /m);
  const sec = end < 0 ? rest : rest.slice(0, end);
  const out = [];
  for (const part of sec.split(/^### /m).slice(1)) {
    const [q, ...a] = part.split('\n');
    const ans = a.join('\n').split(/\n{2,}/).map(x => x.trim()).filter(Boolean).join(' ').replace(/\*\*/g, '');
    if (q.trim() && ans) out.push({ q: q.trim(), a: ans });
  }
  return out;
}

export function generateGuidePage(post, others = [], opts = {}) {
  const root = '../../';
  const nav = navHtml(root, 'guide');
  const canonical = `${SITE_BASE}/${GUIDE.path}/${post.slug}/`;
  const metaTitle = metaTitleOf(post);
  const description = String(post.summary || '').trim().slice(0, 160);
  // 메타 설명: 요약이 120자 미만이면 본문 앞부분 원문 문장을 이어 붙여 120~160자로 (화면 요약은 그대로)
  const metaDesc = buildMetaDescription({ lead: description, paragraphs: paragraphsFromHtml(renderBody(post.body, post.title)), title: post.title }) || description;
  const cover = coverFor(post);
  const hero = firstImage(post.body) || `${root}${cover}`;
  const ogImage = hero.startsWith('/') ? SITE_BASE + hero : (hero.startsWith('../') ? `${SITE_BASE}/${cover}` : hero);
  const date = post.date || new Date().toISOString().slice(0, 10);
  const tag = post.tag || GUIDE.name;
  const titleJ = jsonStr(post.title), descJ = jsonStr(metaDesc);

  const faq = FAQ_SCHEMA_SLUGS.has(post.slug) ? faqFromBody(post.body) : [];
  const faqJ = faq.length ? `,{"@context":"https://schema.org","@type":"FAQPage","mainEntity":[${faq.map(f => `{"@type":"Question","name":"${jsonStr(f.q)}","acceptedAnswer":{"@type":"Answer","text":"${jsonStr(f.a)}"}}`).join(',')}]}` : '';
  const schema = `[{"@context":"https://schema.org","@type":"MedicalWebPage","headline":"${titleJ}","description":"${descJ}","url":"${canonical}","image":"${esc(ogImage)}","datePublished":"${date}","dateModified":"${date}","inLanguage":"ko-KR","author":{"@type":"Physician","name":"김상호","honorificPrefix":"원장","worksFor":{"@type":"MedicalBusiness","name":"로코코성형외과","url":"${SITE_BASE}"}},"publisher":{"@type":"MedicalBusiness","name":"로코코성형외과","url":"${SITE_BASE}"},"medicalAudience":{"@type":"MedicalAudience","audienceType":"Patient"},"specialty":"Plastic Surgery"},{"@context":"https://schema.org","@type":"BreadcrumbList","itemListElement":[{"@type":"ListItem","position":1,"name":"홈","item":"${SITE_BASE}/"},{"@type":"ListItem","position":2,"name":"${GUIDE.name}","item":"${SITE_BASE}/${GUIDE.path}/"},{"@type":"ListItem","position":3,"name":"${titleJ}","item":"${canonical}"}]}${faqJ}]`;

  const sources = (post.sources || []).filter(s => s && s.url);
  const sourcesHtml = sources.length
    ? `<div class="guide-sources">
          <p class="guide-sources-title">이 글은 아래 실제 케이스 글을 바탕으로 정리했습니다</p>
          <ul>${sources.map(s => `<li><a href="${esc(s.url)}">${esc(s.title || s.url)}</a></li>`).join('')}</ul>
        </div>`
    : '';

  const lp = landingFor(post);
  const sameLp = (o) => lp && landingFor(o) && landingFor(o).path === lp.path;
  const related = others.filter(o => o.slug !== post.slug)
    .sort((a, b) => (sameLp(b) ? 1 : 0) - (sameLp(a) ? 1 : 0)).slice(0, 5);
  // 이 시술의 대표페이지로 가는 박스 (글 끝 + 사이드바)
  const lpBox = lp
    ? `<div class="guide-landing">
          <p class="guide-landing-label">이 시술 더 알아보기</p>
          <a href="${root}${lp.path}/" class="guide-landing-link"><strong>${esc(lp.label)}</strong><span>방법·회복 과정·전후사진·자주 묻는 질문 한눈에 보기 →</span></a>
        </div>`
    : '';
  const lpSide = lp
    ? `<div class="sidebar-card">
          <p class="sidebar-title">${esc(lp.label)}</p>
          <p class="sidebar-desc">수술 방법과 회복 과정, 전후사진을 한 페이지에서 확인하세요</p>
          <a href="${root}${lp.path}/" class="sidebar-btn">시술 안내 보기 →</a>
        </div>`
    : '';
  const relatedHtml = related.length
    ? `<div class="sidebar-related">
          <p class="sidebar-title">다른 가이드 글</p>
          ${related.map(o => `<a href="${root}${GUIDE.path}/${esc(o.slug)}/" class="related-link">${esc(o.title)}</a>`).join('\n          ')}
        </div>`
    : '';

  return `${headTop(root, metaTitle, metaDesc, canonical, ogImage, 'article', schema, opts.preview)}
<body>
${HEADER(root, nav)}
<section class="article-hero">
  <div class="container">
    <div class="article-breadcrumb">
      <a href="${root}">홈</a><span>›</span>
      <a href="${root}${GUIDE.path}/">${GUIDE.name}</a><span>›</span>
      <span>${esc(post.title.slice(0, 24))}${post.title.length > 24 ? '...' : ''}</span>
    </div>
    <div class="article-hero-inner">
      <div class="article-hero-text">
        <span class="eyebrow">${GUIDE.nameEn}</span>
        <h1 class="article-title">${esc(post.title)}</h1>
        <p class="article-summary">${esc(description)}</p>
        <div class="article-meta">
          <span class="meta-author">김상호 원장</span><span class="dot">·</span>
          <span class="meta-cat">${esc(tag)}</span><span class="dot">·</span>
          <span class="meta-clinic">로코코성형외과</span>
        </div>
      </div>
      <div class="article-hero-img"><img src="${esc(hero)}" alt="${esc(post.title)}" loading="eager"></div>
    </div>
  </div>
</section>
<article class="article-body">
  <div class="container">
    <div class="article-layout">
      <div class="article-content">
        ${renderBody(post.body, post.title)}
        ${sourcesHtml}
        ${lpBox}
        <div class="inline-cta">
          <p class="inline-cta-text">내 경우에도 해당되는지 궁금하신가요?</p>
          <a href="${root}counsel/online/?from=${encodeURIComponent(post.title)}" class="inline-cta-btn">김상호 원장에게 직접 상담하기 →</a>
        </div>
      </div>
      <aside class="article-sidebar">
        ${lpSide}
        <div class="sidebar-card">
          <p class="sidebar-title">전후사진 보기</p>
          <p class="sidebar-desc">로코코에서 수술하신 분들의 실제 케이스를 확인하세요</p>
          <a href="${root}cases/" class="sidebar-btn">전후사진 열람 →</a>
        </div>
        <div class="sidebar-card sidebar-nose-links">
          <p class="sidebar-title">코재수술·늑연골 코성형</p>
          <a href="${root}nose/revision/" class="related-link">코재수술 안내 →</a>
          <a href="${root}nose/rib-cartilage/" class="related-link">자가늑연골 코성형 안내 →</a>
        </div>
        <div class="sidebar-card">
          <p class="sidebar-title">온라인 상담</p>
          <p class="sidebar-desc">02-2135-2702<br>월~금 09:00~18:00<br>토 09:00~16:00<br>일·공휴일 휴진</p>
          <a href="${root}counsel/online/?from=${encodeURIComponent(post.title)}" class="sidebar-btn">상담 신청하기 →</a>
        </div>
        ${relatedHtml}
        <div class="sidebar-related">
          <p class="sidebar-title">${GUIDE.name}</p>
          <a href="${root}${GUIDE.path}/" class="related-link">전체 가이드 보기 →</a>
        </div>
      </aside>
    </div>
  </div>
</article>
${FOOTER(root)}
</body>
</html>`;
}

// ── 목록 페이지 ──
export function generateGuideIndex(posts) {
  const root = '../';
  const nav = navHtml(root, 'guide');
  const canonical = `${SITE_BASE}/${GUIDE.path}/`;
  // 2026-12-02 대표 결정(코 중심): 코 관련 태그 글을 위로, 같은 묶음 안에서는 최신순
  const NOSE_TAGS = ['코성형', '코재수술', '콧구멍', '콧구멍성형'];
  const noseFirst = p => (NOSE_TAGS.includes(p.tag) ? 0 : 1);
  const sorted = [...posts].sort((a, b) => noseFirst(a) - noseFirst(b) || (b.date || '').localeCompare(a.date || '') || String(b.slug).localeCompare(String(a.slug)));
  const ogImage = `${SITE_BASE}/${DEFAULT_IMAGE}`;

  const schema = `[{"@context":"https://schema.org","@type":"CollectionPage","name":"${GUIDE.name}","description":"${jsonStr(GUIDE.listDescription)}","url":"${canonical}","inLanguage":"ko","publisher":{"@type":"MedicalBusiness","name":"로코코성형외과","url":"${SITE_BASE}"}},{"@context":"https://schema.org","@type":"BreadcrumbList","itemListElement":[{"@type":"ListItem","position":1,"name":"홈","item":"${SITE_BASE}/"},{"@type":"ListItem","position":2,"name":"${GUIDE.name}","item":"${canonical}"}]}]`;

  const cards = sorted.map(p => {
    const img = p.image || `${root}${coverFor(p)}`;
    const href = `${esc(p.slug)}/`;
    return `      <a href="${href}" class="card" data-date="${esc(p.date || '')}">
        <div class="card-img">
          <img src="${esc(img)}" alt="${esc(p.title)}" loading="lazy">
          <span class="card-tag">${esc(p.tag || GUIDE.name)}</span>
        </div>
        <div class="card-body">
          <p class="card-title">${esc(p.title)}</p>
          <p class="card-desc">${esc(String(p.summary || '').slice(0, 90))}</p>
          <span class="card-date">${esc((p.date || '').slice(0, 7).replace('-', '. '))}</span>
        </div>
      </a>`;
  }).join('\n');

  return `${headTop(root, GUIDE.listTitle, GUIDE.listDescription, canonical, ogImage, 'website', schema, false)}
<body>
${HEADER(root, nav)}
<section class="article-hero">
  <div class="container">
    <div class="article-breadcrumb"><a href="${root}">홈</a><span>›</span><span>${GUIDE.name}</span></div>
    <div class="article-hero-inner" style="grid-template-columns: 1fr;">
      <div class="article-hero-text">
        <span class="eyebrow">${GUIDE.nameEn}</span>
        <h1 class="article-title">${GUIDE.headline}</h1>
        <p class="article-summary">${GUIDE.intro}</p>
      </div>
    </div>
  </div>
</section>
<section class="section">
  <div class="container">
    <div class="section-head">
      <h2 class="section-label">가이드 글 (${sorted.length}편)</h2>
    </div>
${sorted.length ? `    <div class="card-grid">\n${cards}\n    </div>` : '    <p style="color:var(--gray-400);padding:2rem 0">곧 첫 번째 가이드가 올라옵니다.</p>'}
  </div>
</section>
${FOOTER(root)}
</body>
</html>`;
}
