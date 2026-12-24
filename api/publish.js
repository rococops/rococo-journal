import * as cheerio from 'cheerio';
import { createClient } from '@supabase/supabase-js';
import { navHtml, CAT_NAMES } from '../tools/nav.mjs';
import { buildMetaDescription, paragraphsFromHtml } from '../tools/meta_desc.mjs';
import { GUIDE, SITE_BASE as GUIDE_SITE, generateGuidePage, generateGuideIndex, firstImage } from '../tools/guide.mjs';

const GITHUB_REPO = 'rococops/rococo-journal';
const GITHUB_API  = 'https://api.github.com';
const THUMB_BASE  = 'https://journal.rococops.com/images/thumbnails/';
const SITE_BASE   = 'https://journal.rococops.com';

// ── 카테고리 메타 ──────────────────────────────────────────────
const SUBCATS = [
  {catPath:'cheekbone', subDir:'quick',          subName:'15분 광대축소술',       subNameEn:'Quick Cheekbone Reduction', keywords:'퀵광대 광대축소술',            thumbPool:['1-1.jpg','1-2.jpg','1-3.jpg','1-4.jpg']},
  {catPath:'cheekbone', subDir:'fat-graft',       subName:'심부볼·관자 지방이식',  subNameEn:'Deep Cheek & Temple Fat Graft', keywords:'심부볼지방이식 관자지방이식', thumbPool:['1-1.jpg','1-2.jpg']},
  {catPath:'cheekbone', subDir:'liposuction',     subName:'광대라인 지방흡입',     subNameEn:'Cheekline Liposuction',     keywords:'광대지방흡입 얼굴지방흡입',    thumbPool:['1-1.jpg','1-2.jpg']},
  {catPath:'cheekbone', subDir:'rear',            subName:'뒷광대축소술',          subNameEn:'Rear Cheekbone Reduction',  keywords:'뒷광대축소술 뒷광대',          thumbPool:['1-1.jpg','1-2.jpg']},
  {catPath:'cheekbone', subDir:'revision',        subName:'광대 재수술',           subNameEn:'Cheekbone Revision',        keywords:'광대재수술 광대수술재수술',    thumbPool:['1-1.jpg','1-2.jpg']},
  {catPath:'nose',      subDir:'column',          subName:'진료단상',              subNameEn:'Rhinoplasty Column',        keywords:'코성형 코성형칼럼',            thumbPool:['2-1.jpg','2-2.jpg','2-3.jpg','2-4.jpg']},
  {catPath:'nose',      subDir:'revision',        subName:'코재수술',              subNameEn:'Rhinoplasty Revision',      keywords:'코재수술 코성형재수술',        thumbPool:['2-1.jpg','2-2.jpg']},
  {catPath:'nose',      subDir:'rib-cartilage',   subName:'늑연골 명품코성형',     subNameEn:'Rib Cartilage Rhinoplasty', keywords:'자가늑연골 늑연골코성형',      thumbPool:['2-1.jpg','2-2.jpg']},
  {catPath:'nose',      subDir:'septal',          subName:'비중격연골 코성형',     subNameEn:'Septal Cartilage Rhinoplasty', keywords:'비중격연골코성형',          thumbPool:['2-1.jpg','2-2.jpg']},
  {catPath:'nose',      subDir:'scarless',        subName:'흉터없는 코성형',       subNameEn:'Scarless Rhinoplasty',      keywords:'흉터없는코성형 비개방코성형',  thumbPool:['2-1.jpg','2-2.jpg']},
  {catPath:'nose',      subDir:'hump',            subName:'매부리코',              subNameEn:'Hump Nose Correction',      keywords:'매부리코 매부리코수술',        thumbPool:['2-1.jpg','2-2.jpg']},
  {catPath:'nose',      subDir:'bulbous',         subName:'복코',                  subNameEn:'Bulbous Nose Correction',   keywords:'복코성형 복코교정',            thumbPool:['2-1.jpg','2-2.jpg']},
  {catPath:'nose',      subDir:'osteotomy',       subName:'절골술',                subNameEn:'Osteotomy',                 keywords:'절골술 콧대좁히기',            thumbPool:['2-1.jpg','2-2.jpg']},
  {catPath:'nose',      subDir:'long',            subName:'긴코',                  subNameEn:'Long Nose Correction',      keywords:'긴코수술 긴코교정',            thumbPool:['2-1.jpg','2-2.jpg']},
  {catPath:'nose',      subDir:'columella',       subName:'비주성형',              subNameEn:'Columella Plasty',          keywords:'비주내리기 비주성형',          thumbPool:['2-1.jpg','2-2.jpg']},
  {catPath:'nose',      subDir:'cat',             subName:'비순각 고양이 입매교정',subNameEn:'Cat Eye Lip Line',          keywords:'비순각수술 입매교정',          thumbPool:['2-1.jpg','2-2.jpg']},
  {catPath:'nose',      subDir:'male',            subName:'남자의 코성형',         subNameEn:'Rhinoplasty for Men',       keywords:'남자코성형 남자성형',          thumbPool:['8-1.jpg','8-2.jpg']},
  {catPath:'nose',      subDir:'rhinitis',        subName:'비염수술',              subNameEn:'Rhinitis Surgery',          keywords:'비염수술 하비갑개축소술',      thumbPool:['2-1.jpg','2-2.jpg']},
  {catPath:'nostril',   subDir:'alar-lowering',   subName:'비공내리기',            subNameEn:'Alar Lowering',             keywords:'비공내리기 콧구멍내리기',      thumbPool:['3-1.jpg','3-2.jpg','3-3.jpg']},
  {catPath:'nostril',   subDir:'alar-raising',    subName:'콧날개올리기',          subNameEn:'Alar Raising',              keywords:'콧날개올리기 콧날개성형',      thumbPool:['3-1.jpg','3-2.jpg']},
  {catPath:'nostril',   subDir:'v-shape',         subName:'V형 콧구멍교정',        subNameEn:'V-shape Nostril Correction',keywords:'V형콧구멍교정 콧구멍교정',     thumbPool:['3-1.jpg','3-2.jpg']},
  {catPath:'nostril',   subDir:'reduction',       subName:'콧구멍축소술',          subNameEn:'Nostril Reduction',         keywords:'콧구멍축소술 콧구멍줄이기',   thumbPool:['3-1.jpg','3-2.jpg']},
  {catPath:'nostril',   subDir:'alar-base',       subName:'콧볼축소술',            subNameEn:'Alar Base Reduction',       keywords:'콧볼축소술 콧볼줄이기',        thumbPool:['3-1.jpg','3-2.jpg']},
  {catPath:'forehead',  subDir:'endoscopic',      subName:'내시경 이마거상술',     subNameEn:'Endoscopic Brow Lift',      keywords:'내시경이마거상술 이마거상술',  thumbPool:['4-1.jpg','4-2.jpg']},
  {catPath:'forehead',  subDir:'reduction',       subName:'이마축소술',            subNameEn:'Forehead Reduction',        keywords:'이마축소술 이마성형',          thumbPool:['4-1.jpg','4-2.jpg']},
  {catPath:'eye',       subDir:'correction',      subName:'눈매교정술',            subNameEn:'Ptosis Correction',         keywords:'눈매교정 비절개눈매교정',      thumbPool:['9-1.jpg','9-2.jpg','9-3.jpg']},
  {catPath:'eye',       subDir:'double',          subName:'쌍커풀 자연유착법',     subNameEn:'Natural Adhesion Double Eyelid', keywords:'쌍커풀수술 자연유착법',   thumbPool:['9-1.jpg','9-2.jpg']},
  {catPath:'eye',       subDir:'incision',        subName:'트임성형',              subNameEn:'Canthoplasty',              keywords:'뒷트임 밑트임 앞트임',         thumbPool:['9-1.jpg','9-2.jpg']},
  {catPath:'eye',       subDir:'brow-lift',       subName:'눈썹하거상술',          subNameEn:'Sub-brow Lift',             keywords:'눈썹하거상술 눈썹거상',        thumbPool:['9-1.jpg','9-2.jpg']},
  {catPath:'eye',       subDir:'fat-graft',       subName:'꺼진눈 지방이식',       subNameEn:'Sunken Eye Fat Graft',      keywords:'꺼진눈지방이식 눈지방이식',    thumbPool:['9-1.jpg','9-2.jpg']},
  {catPath:'eye',       subDir:'lower-fat',       subName:'눈밑지방 재배치',       subNameEn:'Lower Eyelid Fat Repositioning', keywords:'눈밑지방재배치 눈밑성형',  thumbPool:['9-1.jpg','9-2.jpg']},
  {catPath:'anti-aging',subDir:'blepharoplasty',  subName:'상·하안검성형',         subNameEn:'Upper & Lower Blepharoplasty', keywords:'상안검성형 하안검성형',      thumbPool:['6-1.jpg','6-2.jpg']},
  {catPath:'anti-aging',subDir:'lifting',         subName:'엘라스티꿈 실리프팅',   subNameEn:'Elasticum Thread Lift',     keywords:'실리프팅 엘라스티꿈리프팅',   thumbPool:['6-1.jpg','6-2.jpg']},
  {catPath:'anti-aging',subDir:'filler-botox',    subName:'필러·보톡스',           subNameEn:'Filler & Botox',            keywords:'필러 보톡스',                  thumbPool:['6-1.jpg','6-2.jpg']},
  {catPath:'anti-aging',subDir:'chin',            subName:'무턱성형',              subNameEn:'Chin Augmentation',         keywords:'무턱수술 무턱성형',            thumbPool:['5-1.jpg','5-2.jpg']},
  {catPath:'anti-aging',subDir:'fat-graft',       subName:'미세지방이식',          subNameEn:'Micro Fat Grafting',        keywords:'미세지방이식 지방이식',        thumbPool:['6-1.jpg','6-2.jpg']},
];

// ── HTML 정제 ──────────────────────────────────────────────────
function fixSrc(src) {
  if (!src) return null;
  src = src.trim();
  if (src.startsWith('//')) return 'https:' + src;
  if (src.startsWith('http://')) return 'https://' + src.slice(7);
  if (src.startsWith('https://')) return src;
  if (src.startsWith('/')) return 'https://rococops.com' + src;
  return 'https://rococops.com/' + src;
}

function cleanText(t) {
  if (!t) return '';
  return t
    .replace(/[​‌‍﻿]/g, '')
    .replace(/ /g, ' ')
    .replace(/https?:\/\/\S+|www\.\S+/gi, '')
    .replace(/\^[\^_\-]*\^[;*]?/g, '')
    .replace(/원문\s*(링크|보기)\s*:?/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function esc(s) {
  return String(s)
    .replace(/&/g,'&amp;').replace(/</g,'&lt;')
    .replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

function buildArticleBlocks(html, altText) {
  const $ = cheerio.load(html || '');
  const blocks = [];
  const images = [];
  const alt = esc(altText);

  const BLOCK_TAGS = new Set(['p','div','li','td','th','h1','h2','h3','h4','blockquote']);

  function walk(el) {
    if (el.type === 'text') {
      const t = cleanText(el.data || '');
      if (t) blocks.push({type:'text', val:t});
      return;
    }
    if (el.type !== 'tag') return;
    const tag = el.name.toLowerCase();
    if (tag === 'script' || tag === 'style') return;

    if (tag === 'img') {
      const src = fixSrc($(el).attr('src'));
      if (src) { blocks.push({type:'img', val:src}); images.push(src); }
      return;
    }

    // 네이버 관련글 박스
    if (tag === 'blockquote') {
      const style = $(el).attr('style') || '';
      if (style.includes('se2.naver.com')) {
        const a = $(el).find('a').first();
        let href = (a.attr('href') || '').trim().replace(/(%E2%80%8B|[​‌‍﻿])+$/i, '');
        if (href.startsWith('http://')) href = 'https://' + href.slice(7);
        let title = '';
        $(el).find('p,span').each((_, el2) => {
          const t = cleanText($(el2).text());
          if (t && !t.startsWith('http')) { title = t; return false; }
        });
        if (href) blocks.push({type:'related', val:{href, title: title || '관련 글 보기'}});
        return;
      }
    }

    if (BLOCK_TAGS.has(tag)) {
      let textParts = [];
      $(el).contents().each((_, child) => {
        if (child.type === 'tag' && (child.name === 'img' || $(child).find('img').length)) {
          const t = cleanText(textParts.join(' '));
          if (t) { blocks.push({type:'text', val:t}); textParts = []; }
          walk(child);
        } else {
          textParts.push(child.type === 'text' ? (child.data || '') : $(child).text());
        }
      });
      const t = cleanText(textParts.join(' '));
      if (t) blocks.push({type:'text', val:t});
      return;
    }

    $(el).contents().each((_, child) => walk(child));
  }

  $.root().children().each((_, el) => walk(el));

  // 연속 중복 이미지 제거
  const out = [];
  let lastImg = null;
  for (const b of blocks) {
    if (b.type === 'img' && b.val === lastImg) continue;
    out.push(b);
    lastImg = b.type === 'img' ? b.val : null;
  }

  const parts = out.map(b => {
    if (b.type === 'text') return `<p>${esc(b.val)}</p>`;
    if (b.type === 'related') return `<p class="related-post-link"><a href="${b.val.href}" target="_blank" rel="noopener">${esc(b.val.title)} →</a></p>`;
    return `<img src="${b.val}" alt="${alt}" loading="lazy">`;
  });

  return { html: parts.join('\n        '), images };
}

// ── SEO 제목 규칙 (tools/seo_title.py 와 동일해야 함 — 수정 시 두 곳을 함께 맞출 것) ──
// 서브카테고리 고정 문구 대신 원장님이 쓴 글 제목(H1)을 <title>로 사용.
const SEO_BRAND_FULL = '로코코성형외과 김상호 원장';
const SEO_BRAND_SHORT = '로코코성형외과';
const SEO_MAX_LEN = 60;
const SEO_DATE_ONLY = /^\s*\d{4}\s*[.\-/]?\s*(\d{1,2}\s*[.\-/]?\s*)?(\d{1,2}\.?)?\s*$/;

function seoHasKeyword(h1, keywords) {
  const h = h1.replace(/\s+/g, '');
  const k = (keywords || '').replace(/[\s,/·]+/g, '');
  for (let i = 0; i + 3 <= k.length; i++) {
    if (h.includes(k.slice(i, i + 3))) return true;
  }
  return false;
}

function seoTitle(h1, keywords) {
  h1 = String(h1 || '').replace(/\s+/g, ' ').trim();
  keywords = String(keywords || '').trim();
  let base;
  if (!h1 || SEO_DATE_ONLY.test(h1) || h1.length < 6) {
    const label = h1.replace(/[. ]+$/, '');
    base = label ? `${keywords} (${label})` : keywords;
  } else {
    base = h1;
    if (keywords && !seoHasKeyword(h1, keywords)) {
      const candidate = `${h1} — ${keywords}`;
      if (candidate.length + ` | ${SEO_BRAND_SHORT}`.length <= SEO_MAX_LEN) base = candidate;
    }
  }
  let full = `${base} | ${SEO_BRAND_FULL}`;
  if (full.length > SEO_MAX_LEN) full = `${base} | ${SEO_BRAND_SHORT}`;
  return full;
}

// ── 페이지 템플릿 ──────────────────────────────────────────────
function generatePage({title, metaTitle, description, metaDescription, ogImage, ogUrl, date,
  catPath, catName, subDir, subName, subNameEn, heroImage, content, originUrl}) {
  const root = '../../../';
  const listRoot = '../';
  const titleJ = title.replace(/"/g,'\\"');
  // 메타 설명(검색 결과용)은 120~160자 본문 발췌, 화면 요약(article-summary)은 입력한 요약 그대로
  const metaDesc = metaDescription || description;
  const descJ  = metaDesc.replace(/"/g,'\\"');
  const catJ   = catName.replace(/"/g,'\\"');
  const subJ   = subName.replace(/"/g,'\\"');
  const originCard = originUrl
    ? `        <div class="sidebar-card">
          <p class="sidebar-title">원본 글 보기</p>
          <p class="sidebar-desc">로코코성형외과 블로그에서 이 글의 원본을 확인할 수 있습니다</p>
          <a href="${originUrl}" class="sidebar-btn" target="_blank" rel="noopener">원문 보러가기 →</a>
        </div>`
    : '';
  const nav = navHtml(root, catPath);
  return `<!DOCTYPE html>
<html lang="ko">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>${esc(metaTitle)}</title>
<meta name="description" content="${esc(metaDesc)}">
<meta property="og:title" content="${esc(metaTitle)}">
<meta property="og:description" content="${esc(metaDesc)}">
<meta property="og:image" content="${ogImage}">
<meta name="twitter:card" content="summary_large_image">
<meta property="og:url" content="${ogUrl}">
<meta property="og:type" content="article">
<link rel="canonical" href="${ogUrl}">
<link rel="alternate" hreflang="ko" href="${ogUrl}">
<link rel="alternate" hreflang="x-default" href="${ogUrl}">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/favicon.svg">
<script type="application/ld+json">
[{"@context":"https://schema.org","@type":"MedicalWebPage","headline":"${titleJ}","description":"${descJ}","url":"${ogUrl}","image":"${ogImage}","datePublished":"${date}","dateModified":"${date}","inLanguage":"ko-KR","author":{"@type":"Physician","name":"김상호","honorificPrefix":"원장","medicalSpecialty":"PlasticSurgery","hasCredential":{"@type":"EducationalOccupationalCredential","name":"성형외과 전문의","credentialCategory":"성형외과 전문의"},"worksFor":{"@type":"MedicalBusiness","name":"로코코성형외과","url":"${SITE_BASE}"}},"publisher":{"@type":"MedicalBusiness","name":"로코코성형외과","url":"${SITE_BASE}","telephone":"02-2135-2702","address":{"@type":"PostalAddress","streetAddress":"논현로 842 (신사동 599) 압구정빌딩 3층","addressLocality":"강남구","addressRegion":"서울특별시","postalCode":"06025","addressCountry":"KR"},"areaServed":[{"@type":"AdministrativeArea","name":"서울특별시 강남구"},{"@type":"Place","name":"강남"},{"@type":"Place","name":"강남구 압구정"},{"@type":"Place","name":"강남 압구정"},{"@type":"Place","name":"강남구 신사동"},{"@type":"Place","name":"압구정역"},{"@type":"Place","name":"신사역"},{"@type":"Place","name":"논현역"},{"@type":"Place","name":"신논현역"},{"@type":"Place","name":"강남역"}]},"medicalAudience":{"@type":"MedicalAudience","audienceType":"Patient"},"specialty":"Plastic Surgery","about":{"@type":"MedicalProcedure","name":"${subJ}"}},{"@context":"https://schema.org","@type":"BreadcrumbList","itemListElement":[{"@type":"ListItem","position":1,"name":"홈","item":"${SITE_BASE}/"},{"@type":"ListItem","position":2,"name":"${catJ}","item":"${SITE_BASE}/${catPath}/"},{"@type":"ListItem","position":3,"name":"${subJ}","item":"${SITE_BASE}/${catPath}/${subDir}/"},{"@type":"ListItem","position":4,"name":"${titleJ}","item":"${ogUrl}"}]}]
</script>
<link href="https://cdn.jsdelivr.net/gh/moonspam/NanumSquare@2.0/nanumsquare.css" rel="stylesheet">
<link rel="stylesheet" href="${root}css/style.css">
</head>
<body>
<div class="gnb-overlay" id="gnbOverlay"></div>
<header class="site-header" id="header">
  <div class="header-inner">
    <a href="${root}" class="logo"><span class="logo-main">ROCOCO</span><span class="logo-sub">Journal</span></a>
    <button class="nav-toggle" id="navToggle" aria-label="메뉴 열기"><span></span><span></span><span></span></button>
    ${nav}
  </div>
</header>
<section class="article-hero">
  <div class="container">
    <div class="article-breadcrumb">
      <a href="${root}">홈</a><span>›</span>
      <a href="${root}${catPath}/">${catName}</a><span>›</span>
      <a href="${listRoot}">${subName}</a><span>›</span>
      <span>${esc(title.slice(0,24))}${title.length>24?'...':''}</span>
    </div>
    <div class="article-hero-inner">
      <div class="article-hero-text">
        <span class="eyebrow">${subNameEn}</span>
        <h1 class="article-title">${esc(title)}</h1>
        <p class="article-summary">${esc(description)}</p>
        <div class="article-meta">
          <span class="meta-author">김상호 원장</span><span class="dot">·</span>
          <span class="meta-cat">${subName}</span><span class="dot">·</span>
          <span class="meta-clinic">로코코성형외과</span>
        </div>
      </div>
      <div class="article-hero-img"><img src="${heroImage}" alt="${esc(subName)} 로코코성형외과" loading="eager"></div>
    </div>
  </div>
</section>
<article class="article-body">
  <div class="container">
    <div class="article-layout">
      <div class="article-content">
        ${content}
        <div class="inline-cta">
          <p class="inline-cta-text">${subName}에 대해 더 궁금한 점이 있으신가요?</p>
          <a href="${root}counsel/online/?from=${subName}" class="inline-cta-btn">김상호 원장에게 직접 상담하기 →</a>
        </div>
      </div>
      <aside class="article-sidebar">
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
          <a href="${root}counsel/online/?from=${subName}" class="sidebar-btn">상담 신청하기 →</a>
        </div>
        <div class="sidebar-related">
          <p class="sidebar-title">${subName} 다른 글</p>
          <a href="${listRoot}" class="related-link">${subName} 목록 보기 →</a>
        </div>
${originCard}
      </aside>
    </div>
  </div>
</article>
<section class="cta-section">
  <div class="container">
    <div class="cta-grid">
      <a href="${root}cases/" class="cta-card"><div class="cta-card-inner"><span class="cta-label">${subName} 전후사진</span><h3 class="cta-title">실제 수술 결과를<br>직접 확인하세요</h3><p class="cta-desc">로코코에서 진행한 실제 케이스 사진을 확인하세요</p><span class="cta-btn">전후사진 보기 →</span></div></a>
      <a href="${root}counsel/online/?from=${subName}" class="cta-card"><div class="cta-card-inner"><span class="cta-label">온라인 상담</span><h3 class="cta-title">궁금한 점을<br>직접 물어보세요</h3><p class="cta-desc">김상호 원장이 직접 답변해 드립니다</p><span class="cta-btn">상담 신청하기 →</span></div></a>
    </div>
  </div>
</section>
<footer class="site-footer">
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
    <div class="footer-bottom">
      <p>© 2025 Rococo Plastic Surgery. All rights reserved.</p>
    </div>
  </div>
</footer>
<script src="${root}js/main.js"></script>
<a href="https://pf.kakao.com/_xdBpRl" target="_blank" rel="noopener" class="kakao-float">
  <svg width="28" height="28" viewBox="0 0 28 28" fill="none" xmlns="http://www.w3.org/2000/svg">
    <ellipse cx="14" cy="13" rx="12" ry="10" fill="#3C1E1E"/>
    <path d="M10.5 10.5c0-1.1.9-2 2-2h3c1.1 0 2 .9 2 2v2a2 2 0 01-2 2h-.8l-1.7 2.2v-2.2h-.5a2 2 0 01-2-2v-2z" fill="#FEE500"/>
  </svg>
  카카오톡 상담 문의
</a>
</body>
</html>`;
}

// ── GitHub API ──────────────────────────────────────────────────
async function ghFetch(path, token, opts = {}) {
  const res = await fetch(`${GITHUB_API}/repos/${GITHUB_REPO}/contents/${path}`, {
    headers: {
      Authorization: `Bearer ${token}`,
      Accept: 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
    },
    ...opts,
  });
  return res;
}

async function getNextSlug(catPath, subDir, token) {
  const res = await ghFetch(`${catPath}/${subDir}`, token);
  if (!res.ok) return '1001';
  const items = await res.json();
  let max = 1000;
  for (const item of items) {
    if (item.type === 'dir' && /^\d+$/.test(item.name)) {
      max = Math.max(max, parseInt(item.name, 10));
    }
  }
  return String(max + 1);
}

async function pushFile(filePath, content, message, token) {
  // 기존 파일 SHA 확인 (덮어쓰기용)
  const check = await ghFetch(filePath, token);
  const sha = check.ok ? (await check.json()).sha : undefined;

  const body = {
    message,
    content: Buffer.from(content, 'utf-8').toString('base64'),
    branch: 'main',
  };
  if (sha) body.sha = sha;

  const res = await ghFetch(filePath, token, {
    method: 'PUT',
    body: JSON.stringify(body),
  });
  return res.ok;
}

// ── 기존: 카테고리 케이스 글 발행 ────────────────────────────────
async function handlePublishArticle(req, res) {
  const { password, catPath, subDir, title, summary, date, content } = req.body || {};

  // 비밀번호 확인
  if (password !== process.env.ADMIN_PASSWORD) {
    return res.status(401).json({ error: '비밀번호가 올바르지 않습니다.' });
  }

  // 필수 항목
  if (!catPath || !subDir || !title || !content) {
    return res.status(400).json({ error: '필수 항목을 모두 입력해주세요.' });
  }

  const cfg = SUBCATS.find(c => c.catPath === catPath && c.subDir === subDir);
  if (!cfg) return res.status(400).json({ error: '올바르지 않은 카테고리입니다.' });

  const token = process.env.GITHUB_TOKEN;
  if (!token) return res.status(500).json({ error: 'GitHub 토큰이 설정되지 않았습니다.' });

  try {
    const slug = await getNextSlug(catPath, subDir, token);
    const {html: articleHtml, images} = buildArticleBlocks(content, cfg.keywords);
    const description = summary || cleanText(cheerio.load(content).text()).slice(0, 150);
    const metaDescription = buildMetaDescription({ lead: summary, paragraphs: paragraphsFromHtml(articleHtml), title }) || description;
    const ogUrl = `${SITE_BASE}/${catPath}/${subDir}/${slug}/`;
    const ogImage = images[0] || (THUMB_BASE + cfg.thumbPool[0]);
    const heroImage = images[0] || `../../../images/thumbnails/${cfg.thumbPool[0]}`;
    const catName = CAT_NAMES[catPath];
    const pageDate = date || new Date().toISOString().slice(0, 10);

    // 원문 링크 추출
    const $c = cheerio.load(content);
    let originUrl = null;
    $c('*').contents().filter((_, n) => n.type === 'text' && n.data.includes('원문')).each((_, n) => {
      const next = $c(n).next('a');
      if (next.length) { originUrl = next.attr('href') || null; return false; }
    });

    const pageHtml = generatePage({
      title, metaTitle: seoTitle(title, cfg.keywords),
      description, metaDescription, ogImage, ogUrl, date: pageDate,
      catPath, catName, subDir, subName: cfg.subName,
      subNameEn: cfg.subNameEn, heroImage,
      content: articleHtml, originUrl,
    });

    const filePath = `${catPath}/${subDir}/${slug}/index.html`;
    const ok = await pushFile(filePath, pageHtml, `새 글 추가: ${title}`, token);

    if (!ok) return res.status(500).json({ error: 'GitHub push 실패' });

    return res.status(200).json({
      ok: true,
      slug,
      url: ogUrl,
      message: `${filePath} 생성 완료`,
    });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ error: String(e.message) });
  }
}

// ══════════════════════════════════════════════════════════════
// 성형 가이드 — 초안함(drafts 테이블) + 발행
// ══════════════════════════════════════════════════════════════
const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY);
const IMG_BUCKET = 'guide-images';
const SLUG_RE = /^[a-z0-9][a-z0-9-]{2,59}$/;

function isAdmin(req) {
  const pw = (req.headers.authorization || '').replace(/^Bearer\s+/i, '') || req.body?.password;
  return !!pw && pw === process.env.ADMIN_PASSWORD;
}
// 로컬에서 초안을 밀어 넣는 용도(관리자 비밀번호 대신 초안 생성만 가능한 별도 토큰)
function isDraftToken(req) {
  const t = req.headers['x-draft-token'];
  return !!t && !!process.env.DRAFT_API_TOKEN && t === process.env.DRAFT_API_TOKEN;
}

const kstToday = () => new Date(Date.now() + 9 * 3600 * 1000).toISOString().slice(0, 10);

function cleanDraftInput(b) {
  const sources = Array.isArray(b.sources)
    ? b.sources.filter(s => s && s.url).map(s => ({ title: String(s.title || '').slice(0, 200), url: String(s.url).slice(0, 500) })).slice(0, 20)
    : [];
  return {
    title: String(b.title || '').trim().slice(0, 200),
    meta_title: String(b.meta_title || '').trim().slice(0, 120),
    keyword: String(b.keyword || '').trim().slice(0, 100),
    summary: String(b.summary || '').trim().slice(0, 300),
    slug: String(b.slug || '').trim().toLowerCase(),
    tag: String(b.tag || '').trim().slice(0, 40),
    body: String(b.body || '').slice(0, 60000),
    sources,
  };
}

function draftToPost(d) {
  return {
    slug: d.slug, title: d.title, metaTitle: d.meta_title || '', summary: d.summary,
    keyword: d.keyword, tag: d.tag, date: d.publish_date || kstToday(), body: d.body, sources: d.sources || [],
  };
}

// ── GitHub: 여러 파일을 커밋 한 번으로 (글·이미지·목록·사이트맵이 따로 배포되지 않게) ──
async function ghApi(path, token, opts = {}) {
  const r = await fetch(`${GITHUB_API}/repos/${GITHUB_REPO}${path}`, {
    ...opts,
    headers: { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28', 'Content-Type': 'application/json' },
  });
  if (!r.ok) throw new Error(`GitHub ${opts.method || 'GET'} ${path} → ${r.status} ${(await r.text()).slice(0, 200)}`);
  return r.json();
}

async function ghGetText(path, token) {
  const r = await ghFetch(path, token);
  if (!r.ok) return null;
  const j = await r.json();
  return Buffer.from(j.content, 'base64').toString('utf-8');
}

async function commitFiles(files, message, token) {
  const ref = await ghApi('/git/ref/heads/main', token);
  const headSha = ref.object.sha;
  const head = await ghApi(`/git/commits/${headSha}`, token);
  const tree = [];
  for (const f of files) {
    // f.delete: 저장소에서 파일 삭제 (트리에 sha:null)
    if (f.delete) { tree.push({ path: f.path, mode: '100644', type: 'blob', sha: null }); continue; }
    const blob = await ghApi('/git/blobs', token, {
      method: 'POST',
      body: JSON.stringify({ content: f.base64 ?? Buffer.from(f.text, 'utf-8').toString('base64'), encoding: 'base64' }),
    });
    tree.push({ path: f.path, mode: '100644', type: 'blob', sha: blob.sha });
  }
  const newTree = await ghApi('/git/trees', token, { method: 'POST', body: JSON.stringify({ base_tree: head.tree.sha, tree }) });
  const commit = await ghApi('/git/commits', token, { method: 'POST', body: JSON.stringify({ message, tree: newTree.sha, parents: [headSha] }) });
  await ghApi('/git/refs/heads/main', token, { method: 'PATCH', body: JSON.stringify({ sha: commit.sha }) });
  return commit.sha;
}

function addSitemapUrls(xml, urls, lastmod) {
  let out = xml;
  for (const [loc, priority] of urls) {
    if (out.includes(`<loc>${loc}</loc>`)) continue;
    out = out.replace('</urlset>', `  <url>\n    <loc>${loc}</loc>\n    <lastmod>${lastmod}</lastmod>\n    <priority>${priority}</priority>\n  </url>\n</urlset>`);
  }
  return out;
}

function removeSitemapUrl(xml, loc) {
  // 해당 <loc>을 품은 <url>…</url> 블록 하나를 앞쪽 공백째 제거
  const i = xml.indexOf(`<loc>${loc}</loc>`);
  if (i < 0) return xml;
  const start = xml.lastIndexOf('<url>', i);
  const end = xml.indexOf('</url>', i);
  if (start < 0 || end < 0) return xml;
  let s = start;
  while (s > 0 && /\s/.test(xml[s - 1])) s--;
  return xml.slice(0, s) + xml.slice(end + '</url>'.length);
}

// 발행된 가이드 글 페이지를 현재 목록 기준으로 다시 만든다 (사이드바 최신 글 목록·추적 코드 갱신용)
// 초안 기록(drafts, status=published)에 본문이 남아 있는 글만 다시 만들고, 없는 글은 기존 파일을 그대로 둔다
async function rebuildGuidePages(posts) {
  const slugs = posts.map(p => p.slug);
  if (!slugs.length) return [];
  const { data, error } = await supabase.from('drafts').select('*').eq('status', 'published').in('slug', slugs);
  if (error) throw publishError(500, error.message);
  const files = [];
  for (const d of data || []) {
    const entry = posts.find(p => p.slug === d.slug);
    if (!entry || !d.body) continue;
    files.push({ path: `${GUIDE.path}/${d.slug}/index.html`, text: generateGuidePage({ ...draftToPost(d), date: entry.date }, posts) });
  }
  return files;
}

async function readGuidePosts(token) {
  const raw = await ghGetText(`${GUIDE.path}/posts.json`, token);
  try { return raw ? JSON.parse(raw) : []; } catch { return []; }
}

// 발행된 가이드 글을 사이트에서 내린다: 글 페이지 삭제 + 목록·사이트맵에서 제거 + 다른 글 사이드바 갱신
// 초안은 '초안' 상태로 되돌린다 (완전히 지우려면 이어서 draft-delete)
async function guideUnpublish(req, res) {
  const token = process.env.GITHUB_TOKEN;
  if (!token) throw publishError(500, 'GitHub 토큰이 설정되지 않았습니다.');
  const { data: d, error } = await supabase.from('drafts').select('id, slug, title, status').eq('id', req.body?.id).maybeSingle();
  if (error) throw publishError(500, error.message);
  if (!d) throw publishError(404, '초안을 찾을 수 없습니다.');
  if (!SLUG_RE.test(d.slug || '')) throw publishError(400, '주소(슬러그)가 올바르지 않습니다.');

  const before = await readGuidePosts(token);
  const posts = before.filter(p => p.slug !== d.slug);
  const files = [];
  if (posts.length !== before.length) {
    files.push({ path: `${GUIDE.path}/${d.slug}/index.html`, delete: true });
    files.push({ path: `${GUIDE.path}/posts.json`, text: JSON.stringify(posts, null, 1) });
    files.push({ path: `${GUIDE.path}/index.html`, text: generateGuideIndex(posts) });
    files.push(...(await rebuildGuidePages(posts)));
    const sitemap = await ghGetText('sitemap.xml', token);
    if (sitemap) files.push({ path: 'sitemap.xml', text: removeSitemapUrl(sitemap, `${GUIDE_SITE}/${GUIDE.path}/${d.slug}/`) });
    await commitFiles(files, `성형 가이드 내림: ${d.title}`, token);
  }
  await supabase.from('drafts').update({ status: 'draft', published_url: null, scheduled_at: null }).eq('id', d.id);
  return res.status(200).json({ ok: true, removed: posts.length !== before.length });
}

// 모든 가이드 글 페이지와 목록을 현재 코드로 다시 만든다 (템플릿 변경 반영용, 내용은 그대로)
async function guideRebuild(req, res) {
  const token = process.env.GITHUB_TOKEN;
  if (!token) throw publishError(500, 'GitHub 토큰이 설정되지 않았습니다.');
  const posts = await readGuidePosts(token);
  const files = [{ path: `${GUIDE.path}/index.html`, text: generateGuideIndex(posts) }, ...(await rebuildGuidePages(posts))];
  await commitFiles(files, '성형 가이드 페이지 다시 만들기 (템플릿 반영)', token);
  return res.status(200).json({ ok: true, pages: files.length });
}

// 가이드 글별 조회수: 전체 / 최근 7일 (pageviews는 1000행씩 나눠 읽음)
async function guideViews(req, res) {
  const weekAgo = Date.now() - 7 * 86400000;
  const counts = {};
  for (let from = 0; from < 500000; from += 1000) {
    const { data, error } = await supabase.from('pageviews').select('path, created_at')
      .like('path', `/${GUIDE.path}/%`).order('created_at', { ascending: true }).range(from, from + 999);
    if (error) return res.status(500).json({ error: error.message });
    for (const r of data) {
      const m = r.path.match(new RegExp(`^/${GUIDE.path}/([a-z0-9-]+)/?`));
      if (!m) continue;
      const c = counts[m[1]] || (counts[m[1]] = { total: 0, week: 0 });
      c.total++;
      if (Date.parse(r.created_at) >= weekAgo) c.week++;
    }
    if (data.length < 1000) break;
  }
  return res.status(200).json({ ok: true, views: counts });
}

// ── 액션 ──
async function draftList(req, res) {
  const base = 'id, title, keyword, slug, status, updated_at, published_url';
  let { data, error } = await supabase.from('drafts')
    .select(base + ', scheduled_at, publish_error')
    .order('updated_at', { ascending: false }).limit(300);
  // 예약 컬럼(SQL)을 아직 안 만든 상태여도 목록은 보이도록
  if (error && /scheduled_at|publish_error/.test(error.message || '')) {
    ({ data, error } = await supabase.from('drafts').select(base).order('updated_at', { ascending: false }).limit(300));
  }
  if (error) return res.status(500).json({ error: error.message });
  return res.status(200).json({ ok: true, drafts: data });
}

async function draftGet(req, res) {
  const { data, error } = await supabase.from('drafts').select('*').eq('id', req.body?.id).maybeSingle();
  if (error) return res.status(500).json({ error: error.message });
  if (!data) return res.status(404).json({ error: '초안을 찾을 수 없습니다.' });
  return res.status(200).json({ ok: true, draft: data });
}

async function draftSave(req, res, { createOnly = false } = {}) {
  const input = cleanDraftInput(req.body || {});
  if (!input.title) return res.status(400).json({ error: '제목을 입력해주세요.' });
  if (input.slug && !SLUG_RE.test(input.slug)) {
    return res.status(400).json({ error: '주소(슬러그)는 영문 소문자·숫자·하이픈 3~60자로 입력해주세요.' });
  }
  const id = createOnly ? null : req.body?.id;
  if (id) {
    const { error } = await supabase.from('drafts').update({ ...input, updated_at: new Date().toISOString() }).eq('id', id);
    if (error) return res.status(500).json({ error: error.message });
    return res.status(200).json({ ok: true, id });
  }
  const { data, error } = await supabase.from('drafts').insert({ ...input, status: 'draft' }).select('id').single();
  if (error) return res.status(500).json({ error: error.message });
  return res.status(200).json({ ok: true, id: data.id });
}

async function draftDelete(req, res) {
  const { error } = await supabase.from('drafts').delete().eq('id', req.body?.id);
  if (error) return res.status(500).json({ error: error.message });
  return res.status(200).json({ ok: true });
}

// 편집 중 임시 이미지 — 즉시 미리보기가 되도록 공개 버킷에 올리고, 발행할 때 저장소로 옮김
async function imageUpload(req, res) {
  const m = String(req.body?.dataUrl || '').match(/^data:(image\/(jpeg|png|webp));base64,(.+)$/);
  if (!m) return res.status(400).json({ error: '지원하지 않는 이미지 형식입니다.' });
  const buf = Buffer.from(m[3], 'base64');
  if (buf.length > 3.5 * 1024 * 1024) return res.status(413).json({ error: '이미지 용량이 너무 큽니다.' });
  const ext = m[2] === 'png' ? 'png' : m[2] === 'webp' ? 'webp' : 'jpg';
  const path = `${kstToday()}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;

  let { error } = await supabase.storage.from(IMG_BUCKET).upload(path, buf, { contentType: m[1] });
  if (error && /bucket/i.test(error.message || '')) {
    await supabase.storage.createBucket(IMG_BUCKET, { public: true });
    ({ error } = await supabase.storage.from(IMG_BUCKET).upload(path, buf, { contentType: m[1] }));
  }
  if (error) return res.status(500).json({ error: error.message });
  const { data } = supabase.storage.from(IMG_BUCKET).getPublicUrl(path);
  return res.status(200).json({ ok: true, url: data.publicUrl });
}

async function draftPreview(req, res) {
  const input = cleanDraftInput(req.body || {});
  const slug = SLUG_RE.test(input.slug) ? input.slug : 'preview';
  const html = generateGuidePage(draftToPost({ ...input, slug }), [], { preview: true });
  return res.status(200).json({ ok: true, html });
}

// 발행 실패를 HTTP 상태코드와 함께 던지기 위한 에러
function publishError(status, message) {
  const e = new Error(message);
  e.status = status;
  return e;
}

async function guidePublish(req, res) {
  const url = await publishDraftById(req.body?.id);
  return res.status(200).json({ ok: true, url });
}

// 관리자 "발행" 버튼과 예약 발행(크론)이 함께 쓰는 실제 발행 로직
async function publishDraftById(id) {
  const token = process.env.GITHUB_TOKEN;
  if (!token) throw publishError(500, 'GitHub 토큰이 설정되지 않았습니다.');

  const { data: d, error } = await supabase.from('drafts').select('*').eq('id', id).maybeSingle();
  if (error) throw publishError(500, error.message);
  if (!d) throw publishError(404, '초안을 찾을 수 없습니다.');
  if (!d.title || !d.body) throw publishError(400, '제목과 본문이 필요합니다.');
  if (!d.summary) throw publishError(400, '요약(검색 결과에 보이는 설명)을 입력해주세요.');
  if (!SLUG_RE.test(d.slug || '')) throw publishError(400, '주소(슬러그)를 영문 소문자·숫자·하이픈으로 입력해주세요. 예: contracted-nose-causes');

  const files = [];
  const today = kstToday();
  let body = d.body;

  // 1) 임시 이미지를 사이트 저장소로 옮기고 본문 주소를 교체 (임시 저장소가 사라져도 글은 유지)
  const pubPrefix = `/storage/v1/object/public/${IMG_BUCKET}/`;
  const urls = [...new Set([...body.matchAll(/\[\[img:(.+?)(?:\|.*?)?\]\]/gs)].map(m => m[1].trim()))].filter(u => u.includes(pubPrefix));
  let n = 0;
  for (const url of urls) {
    const r = await fetch(url);
    if (!r.ok) throw publishError(500, `이미지를 불러오지 못했습니다: ${url}`);
    const buf = Buffer.from(await r.arrayBuffer());
    const ext = (url.split('.').pop() || 'jpg').split('?')[0].toLowerCase();
    const repoPath = `images/guide/${d.slug}-${++n}.${['jpg', 'jpeg', 'png', 'webp'].includes(ext) ? ext : 'jpg'}`;
    files.push({ path: repoPath, base64: buf.toString('base64') });
    body = body.split(url).join('/' + repoPath);
  }

  // 2) 목록 데이터 갱신
  const postsRaw = await ghGetText(`${GUIDE.path}/posts.json`, token);
  let posts = [];
  try { posts = postsRaw ? JSON.parse(postsRaw) : []; } catch { posts = []; }
  const existing = posts.find(p => p.slug === d.slug);
  const date = existing?.date || today;
  const post = { ...draftToPost({ ...d, body }), date };
  const entry = { slug: d.slug, title: d.title, metaTitle: d.meta_title || '', summary: d.summary, keyword: d.keyword, tag: d.tag, date, image: firstImage(body) };
  posts = [entry, ...posts.filter(p => p.slug !== d.slug)];

  files.push({ path: `${GUIDE.path}/${d.slug}/index.html`, text: generateGuidePage(post, posts) });
  files.push({ path: `${GUIDE.path}/posts.json`, text: JSON.stringify(posts, null, 1) });
  files.push({ path: `${GUIDE.path}/index.html`, text: generateGuideIndex(posts) });

  // 3) 사이트맵 반영
  const sitemap = await ghGetText('sitemap.xml', token);
  if (sitemap) {
    files.push({
      path: 'sitemap.xml',
      text: addSitemapUrls(sitemap, [
        [`${GUIDE_SITE}/${GUIDE.path}/`, '0.8'],
        [`${GUIDE_SITE}/${GUIDE.path}/${d.slug}/`, '0.8'],
      ], today),
    });
  }

  await commitFiles(files, `성형 가이드 ${existing ? '수정' : '발행'}: ${d.title}`, token);

  const url = `${GUIDE_SITE}/${GUIDE.path}/${d.slug}/`;
  await supabase.from('drafts').update({ status: 'published', published_url: url, body, updated_at: new Date().toISOString() }).eq('id', d.id);
  return url;
}

// ── 예약 발행 ──────────────────────────────────────────────
// 하루 발행 시각(한국시간). Vercel 무료 요금제 크론은 하루 1회씩만 돌 수 있어
// vercel.json에 시각별 크론을 따로 두고, 실제 실행은 그 시각 ±59분 안에서 들쭉날쭉하게 일어난다.
const SLOT_HOURS_KST = [9, 15, 21];
const KST_MS = 9 * 3600 * 1000;

// 한국 날짜(YYYY-MM-DD 기준 자정)를 일 단위로 다루기 위한 값: 한국시간 기준 "날짜 번호"
const kstDayNumber = (ms) => Math.floor((ms + KST_MS) / 86400000);
const slotToUtcIso = (dayNumber, hourKst) => new Date(dayNumber * 86400000 + hourKst * 3600000 - KST_MS).toISOString();

function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

// 같은 키워드가 연달아 나가지 않게 키워드별로 번갈아 섞는다
function interleaveByKeyword(drafts) {
  const groups = new Map();
  for (const d of drafts) {
    const k = (d.keyword || '').trim() || '-';
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k).push(d);
  }
  const lists = shuffle([...groups.values()]);
  const out = [];
  while (lists.some(l => l.length)) {
    for (const l of lists) if (l.length) out.push(l.shift());
  }
  return out;
}

// 예약 배정 옵션(모두 선택). 없으면 기존 동작(평일 하루 1~2편) 그대로.
//   weekdays: 발행 요일 목록, 0=일 1=월 … 6=토 (예: [1,4] = 월·목)
//   excludeDates: 발행하지 않을 한국 날짜 목록 ['2027-01-01', …] (공휴일은 코드에 박지 않고 호출 때 넘김)
//   maxPerDay: 하루 최대 편수 1 또는 2
//   dryRun: true면 저장하지 않고 배정안만 돌려줌. ids 없이 count(최대 50)만 줘도 됨
function parseScheduleOptions(body) {
  const o = {};
  if (body?.weekdays !== undefined) {
    if (!Array.isArray(body.weekdays) || !body.weekdays.length || !body.weekdays.every(n => Number.isInteger(n) && n >= 0 && n <= 6)) {
      return { error: 'weekdays는 0(일)~6(토) 정수 목록이어야 합니다.' };
    }
    o.weekdays = new Set(body.weekdays);
  }
  if (body?.excludeDates !== undefined) {
    if (!Array.isArray(body.excludeDates) || !body.excludeDates.every(s => /^\d{4}-\d{2}-\d{2}$/.test(s) && !isNaN(Date.parse(s + 'T00:00:00Z')))) {
      return { error: 'excludeDates는 YYYY-MM-DD 날짜 목록이어야 합니다.' };
    }
    // 'YYYY-MM-DD'의 UTC 자정 = 한국 날짜 번호와 같은 기준(kstDayNumber는 한국 자정을 하루 경계로 씀)
    o.excluded = new Set(body.excludeDates.map(s => Math.floor(Date.parse(s + 'T00:00:00Z') / 86400000)));
  }
  if (body?.maxPerDay !== undefined) {
    if (![1, 2].includes(body.maxPerDay)) return { error: 'maxPerDay는 1 또는 2여야 합니다.' };
    o.maxPerDay = body.maxPerDay;
  }
  o.dryRun = body?.dryRun === true;
  return o;
}

// 배정안 계산(저장 없음). startDay부터 조건에 맞는 날에 시각을 붙여 n편 배정
function buildSchedulePlan(n, startDay, opts) {
  const days = [];
  let day = startDay;
  let remaining = n;
  for (let guard = 0; remaining > 0 && guard < 3660; guard++, day++) {
    // 날짜 번호 0 = 1970-01-01(목요일) → (day + 4) % 7 이 0이면 일요일, 6이면 토요일
    const dow = (day + 4) % 7;
    if (opts.weekdays ? !opts.weekdays.has(dow) : (dow === 0 || dow === 6)) continue;
    if (opts.excluded?.has(day)) continue;
    const count = opts.maxPerDay === 1 ? 1 : (Math.random() < 0.5 ? 1 : 2);
    const hours = shuffle(SLOT_HOURS_KST).slice(0, Math.min(count, remaining)).sort((a, b) => a - b);
    for (const h of hours) days.push(slotToUtcIso(day, h));
    remaining -= hours.length;
  }
  return days;
}

// 선택한 초안들을 이미 잡힌 예약 다음 날부터 평일(월~금)에만 하루 1~2편씩, 9·15·21시 중 무작위 시각에 배정
// (옵션으로 요일·제외 날짜·하루 최대 편수를 바꿀 수 있음 — parseScheduleOptions 참고)
async function draftSchedule(req, res) {
  const opts = parseScheduleOptions(req.body);
  if (opts.error) return res.status(400).json({ error: opts.error });
  const ids = Array.isArray(req.body?.ids) ? req.body.ids.filter(Boolean).slice(0, 300) : [];

  // 드라이런 + ids 없음: 가짜 n편으로 날짜만 계산해 돌려줌(DB 쓰기 없음)
  if (opts.dryRun && !ids.length) {
    const n = Math.min(Math.max(parseInt(req.body?.count, 10) || 0, 1), 50);
    const { data: last } = await supabase.from('drafts').select('scheduled_at')
      .eq('status', 'scheduled').order('scheduled_at', { ascending: false }).limit(1);
    const tomorrow = kstDayNumber(Date.now()) + 1;
    const start = last?.[0]?.scheduled_at ? Math.max(tomorrow, kstDayNumber(Date.parse(last[0].scheduled_at)) + 1) : tomorrow;
    const slots = buildSchedulePlan(n, start, opts);
    return res.status(200).json({ ok: true, dryRun: true, lastScheduled: last?.[0]?.scheduled_at || null, plan: slots.map((s, i) => ({ id: null, title: `(드라이런 ${i + 1})`, scheduled_at: s })), skipped: [] });
  }
  if (!ids.length) return res.status(400).json({ error: '예약할 초안을 선택해주세요.' });

  const { data: picked, error } = await supabase.from('drafts').select('id, title, keyword, summary, slug, status, updated_at').in('id', ids);
  if (error) return res.status(500).json({ error: error.message });

  // 안전장치: 같은 주소로 이미 발행·예약된 글이 있으면 덮어쓰지 않게 빼고,
  // 선택 안에서 주소가 겹치면(구버전/신버전) 가장 최근에 고친 것 하나만 남긴다
  const { data: taken } = await supabase.from('drafts').select('slug').in('status', ['published', 'scheduled']);
  const takenSlugs = new Set((taken || []).map(t => t.slug));
  const skipped = [];
  const bySlug = new Map();
  for (const d of (picked || [])) {
    if (!(d.status === 'draft' || d.status === 'failed')) { skipped.push({ title: d.title, reason: '이미 예약·발행됨' }); continue; }
    if (!d.summary || !SLUG_RE.test(d.slug || '')) { skipped.push({ title: d.title, reason: '요약 또는 주소가 비어 있음' }); continue; }
    if (takenSlugs.has(d.slug)) { skipped.push({ title: d.title, reason: '같은 주소로 이미 발행·예약된 글이 있음' }); continue; }
    const prev = bySlug.get(d.slug);
    if (prev && Date.parse(prev.updated_at) >= Date.parse(d.updated_at)) { skipped.push({ title: d.title, reason: '같은 주소의 더 최근 초안이 있음' }); continue; }
    if (prev) skipped.push({ title: prev.title, reason: '같은 주소의 더 최근 초안이 있음' });
    bySlug.set(d.slug, d);
  }
  const targets = interleaveByKeyword([...bySlug.values()]);
  if (!targets.length) return res.status(400).json({ error: '예약할 수 있는 초안이 없습니다.', skipped });

  const { data: last } = await supabase.from('drafts').select('scheduled_at')
    .eq('status', 'scheduled').order('scheduled_at', { ascending: false }).limit(1);
  const tomorrow = kstDayNumber(Date.now()) + 1;
  const day = last?.[0]?.scheduled_at ? Math.max(tomorrow, kstDayNumber(Date.parse(last[0].scheduled_at)) + 1) : tomorrow;

  const slots = buildSchedulePlan(targets.length, day, opts);
  if (slots.length < targets.length) return res.status(400).json({ error: '조건에 맞는 날짜가 부족합니다.' });
  const plan = targets.map((t, i) => ({ id: t.id, title: t.title, scheduled_at: slots[i] }));
  if (opts.dryRun) return res.status(200).json({ ok: true, dryRun: true, plan, skipped });

  for (const p of plan) {
    const { error: e } = await supabase.from('drafts')
      .update({ status: 'scheduled', scheduled_at: p.scheduled_at, publish_error: null }).eq('id', p.id);
    if (e) return res.status(500).json({ error: e.message });
  }
  return res.status(200).json({ ok: true, plan, skipped });
}

async function draftUnschedule(req, res) {
  const { error } = await supabase.from('drafts')
    .update({ status: 'draft', scheduled_at: null }).eq('id', req.body?.id).eq('status', 'scheduled');
  if (error) return res.status(500).json({ error: error.message });
  return res.status(200).json({ ok: true });
}

// 크론이 부르는 곳: 시간이 된 예약 글 중 가장 이른 것 1편만 발행 (한꺼번에 몰려 나가지 않게)
async function publishDue(req, res) {
  const { data: due, error } = await supabase.from('drafts').select('id, title')
    .eq('status', 'scheduled').lte('scheduled_at', new Date().toISOString())
    .order('scheduled_at', { ascending: true }).limit(1);
  if (error) return res.status(500).json({ error: error.message });
  if (!due?.length) return res.status(200).json({ ok: true, published: null });

  const d = due[0];
  try {
    const url = await publishDraftById(d.id);
    return res.status(200).json({ ok: true, published: url });
  } catch (e) {
    await supabase.from('drafts').update({ status: 'failed', publish_error: String(e.message).slice(0, 500) }).eq('id', d.id);
    return res.status(200).json({ ok: false, failed: d.title, error: e.message });
  }
}

const isCron = (req) => !!process.env.CRON_SECRET && req.headers.authorization === `Bearer ${process.env.CRON_SECRET}`;

// ── 핸들러 (기존 케이스 글 발행 + 성형 가이드 액션) ─────────────────
export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', 'https://journal.rococops.com');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Draft-Token');
  if (req.method === 'OPTIONS') return res.status(200).end();

  const action = req.query?.action;
  // Vercel 크론은 GET으로 부르고 CRON_SECRET을 Authorization 헤더에 실어 보낸다
  if (req.method === 'GET' && action === 'publish-due') {
    if (!isCron(req)) return res.status(401).json({ error: '인증 실패' });
    try { return await publishDue(req, res); }
    catch (e) { console.error(e); return res.status(500).json({ error: String(e.message) }); }
  }
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  if (!action) return handlePublishArticle(req, res);

  try {
    if (action === 'draft-create' && (isDraftToken(req) || isAdmin(req))) return await draftSave(req, res, { createOnly: true });
    // 초안 토큰으로는 목록 보기와 예약 걸기까지만 허용 (발행·삭제·수정은 관리자 비밀번호 필요)
    if (isDraftToken(req) && action === 'draft-list') return await draftList(req, res);
    if (isDraftToken(req) && action === 'draft-schedule') return await draftSchedule(req, res);
    if (isDraftToken(req) && action === 'guide-rebuild') return await guideRebuild(req, res);
    if (!isAdmin(req)) return res.status(401).json({ error: '인증 실패' });
    if (action === 'draft-list') return await draftList(req, res);
    if (action === 'draft-get') return await draftGet(req, res);
    if (action === 'draft-save') return await draftSave(req, res);
    if (action === 'draft-delete') return await draftDelete(req, res);
    if (action === 'image-upload') return await imageUpload(req, res);
    if (action === 'draft-preview') return await draftPreview(req, res);
    if (action === 'guide-publish') return await guidePublish(req, res);
    if (action === 'draft-schedule') return await draftSchedule(req, res);
    if (action === 'draft-unschedule') return await draftUnschedule(req, res);
    if (action === 'guide-unpublish') return await guideUnpublish(req, res);
    if (action === 'guide-rebuild') return await guideRebuild(req, res);
    if (action === 'guide-views') return await guideViews(req, res);
    return res.status(400).json({ error: '잘못된 요청입니다.' });
  } catch (e) {
    console.error(e);
    return res.status(e.status || 500).json({ error: String(e.message) });
  }
}
