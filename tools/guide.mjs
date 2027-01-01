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
  return esc(s).replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/\[([^\[\]]+)\]\((\/[a-z0-9/_-]+\/)\)/g, '<a href="$2" style="text-decoration:underline;text-underline-offset:3px">$1</a>'); // [글자](/guide/…/) 사이트 안 링크만
}

// 본문 문법(원장님이 초안함에서 편집하는 형식):
//   ## 소제목 / ### 작은 소제목 / - 목록 / 빈 줄로 문단 구분 / **굵게** / [글자](/guide/…/) 사이트 안 링크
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
<meta name="twitter:card" content="summary_large_image">
<meta property="og:url" content="${canonical}">
<meta property="og:type" content="${ogType}">
<meta property="og:site_name" content="로코코성형외과 저널">
<link rel="canonical" href="${canonical}">
<link rel="alternate" hreflang="ko" href="${canonical}">
<link rel="alternate" hreflang="x-default" href="${canonical}">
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

// 짧은 답 박스(12/22 AI 노출 확대, 대표 "진행하자"): AI 노출 리포트 정보형 질문에 맞는 가이드 맨 위에 둔다.
// 답 문장은 본문에 있는 문장을 그대로 옮긴 것만 쓴다. 본문에 없는 문장이 섞이면 박스를 아예 그리지 않는다
const ANSWER_BOX = {
  'alar-lowering-side-effects': { q: '비공내리기 부작용, 가장 많이 느끼는 것은?', a: ['코끝이 벙벙해 보이는 것 때문에 수술 후 불안해하시는 분이 1년에 2~3명 정도 계십니다.', '대부분은 붓기가 빠진 뒤 만족하시니, 3개월은 기다려 보시길 권합니다.'] },
  'rib-cartilage-rhinoplasty-guide': { q: '늑연골 코성형 흉터는 얼마나 남나요?', a: ['절개는 대부분 약 2cm, 손가락 끝 한 마디 길이입니다.', '연골을 얻고 상처를 닫기까지 15분 정도 걸립니다.', '흉터는 보통 진한 색 때문에 눈에 띄는데, 이 색소침착은 1~2년 지나면서 계속 흐려집니다.'] },
  'contracted-nose-causes-and-correction': { q: '구축코 증상은?', a: ['구축코는 코 수술 후 시간이 지나면서 코끝이 위로 들려 올라가고 쪼그라드는 상태를 말합니다.', '흔히 "들창코가 됐다", "콧구멍이 너무 보인다"고 표현하시는 경우가 여기에 해당합니다.'] },
  'rib-cartilage-recovery': { q: '늑연골 코성형 회복 기간과 붓기는?', a: ['회복 기간은 2주 정도로 보고, 세안과 화장은 1주일부터 하시면 됩니다.', '수술 후 3개월이면 큰 붓기가 대부분 빠지고, 이후 잔붓기는 1년 6개월까지 계속 빠집니다.'] },
  'rib-cartilage-dorsum': { q: '콧대에 실리콘과 늑연골 중 뭐가 나은가요?', a: ['늑연골 코성형을 할 때 저는 대부분 코끝에만 늑연골을 쓰고 콧대는 실리콘 보형물로 높입니다.', '그래서 지금은 보형물을 도저히 쓸 수 없다고 판단될 때만 콧대에 늑연골을 씁니다.', '실리콘이 계속 염증을 일으키는 분에게는 여러 단점에도 불구하고 늑연골이 최선일 수 있습니다.'] },
  'rib-cartilage-side-effects': { q: '늑연골 코성형 부작용은 뭐가 있나요?', a: ['늑연골 코성형의 부작용은 늑연골을 얻는 자리와 코, 두 곳으로 나눠 보시면 됩니다.', '늑연골을 얻는 자리에서는 기흉과 흉터를, 코에서는 휘어짐과 흡수, 코끝이 뾰족하게 비치는 문제를 걱정하시는 분이 많습니다.', '저는 대부분의 경우 9번, 가끔 8번 늑연골을 얻기 때문에 기흉 등의 문제가 생길 가능성이 거의 없습니다.'] },
  'alar-lowering-recovery': { q: '비공내리기 회복 기간은?', a: ['보통 2주 정도면 일상생활에 큰 지장이 없습니다.', '3개월이 지나면 큰 붓기가 빠지고 이식된 귀연골이 부드러워지면서 코끝 라인이 살아납니다.'] },
  'revision-rhinoplasty-timing': { q: '코재수술은 언제 해도 되나요?', a: ['코재수술은 이전 수술 후 6개월이 지난 뒤에 합니다.', '6개월이 지난 뒤에도 코를 만져봐서 조직이 얼마나 부드러워졌는지로 판단하며, 1년 이상 걸릴 수도 있습니다.'] },
  'revision-rhinoplasty-side-effects': { q: '코재수술을 받을 때는 어떤 위험이 있나요?', a: ['제가 하는 수술 중에서는 보형물을 쓰는 코재수술이 염증 가능성이 가장 높습니다.', '흉살이 생긴 자리에 보형물을 다시 넣게 되니 혈액순환이 더 좋지 않습니다.', '코재수술은 이전 수술 후 6개월이 지난 뒤에 합니다.'] },
  'revision-rhinoplasty-dorsum': { q: '콧대 시작점은 어디에 잡나요?', a: ['요즘은 대략 눈동자 위치를 콧대 시작점으로 잡습니다.', '시작점이 낮아지면 코가 짧아 보여서 좀 더 어려 보입니다.', '원래 코가 짧은 분은 시작점을 높여서 코가 길어 보이게 디자인합니다.'] },
  'revision-rhinoplasty-smoking': { q: '코수술 후 담배, 왜 안 되나요?', a: ['니코틴이 말초혈관을 수축시켜 상처 부위 혈류가 줄어듭니다.', '그러면 치유가 늦어지고, 항생제와 면역세포도 상처까지 잘 가지 못합니다.', '수술 전후에는 일반 담배는 물론 궐련형 전자담배도 끊으셔야 합니다.'] },
  'rib-cartilage-upturned-nose': { q: '코끝이 들렸는데 다시 내릴 수 있나요?', a: ['들린 코끝을 내리면 상처가 아무는 동안 원래대로 돌아가려는 힘이 매우 강하게 걸립니다.', '그래서 저는 자가늑연골로 코끝을 내리는 것을 권합니다.'] },
  'alar-lowering-nostril-causes': { q: '콧구멍이 많이 보이면 어떤 수술을 하나요?', a: ['콧구멍을 가리고 싶어 비공내리기를 생각하고 오시는 분이 많지만, 콧구멍이 보이는 원인에 따라 맞는 수술이 다릅니다.', '두 가지 이상 원인이 함께 있는 경우도 많습니다.'] },
  'revision-rhinoplasty-deviated': { q: '코수술 후 코가 휘었어요, 왜 그런가요?', a: ['가장 큰 원인은 잘못된 진단이라고 생각합니다.', '휜 바닥을 바로잡지 않고 코를 높이면, 높아진 만큼 더 휘어 보이게 됩니다.'] },
  'revision-rhinoplasty-inflammation': { q: '코수술 후 염증이 생기면 어떻게 하나요?', a: ['코가 부으면 최대한 당일 수술받은 병원에 연락하고 방문하세요.', '초기에 대처하면 대부분 정상으로 돌아갑니다.'] },
  'cheekbone-reduction-cheek-sagging': { q: '광대축소술 후 볼처짐은 왜 생기나요?', a: ['광대축소술 후 볼처짐은 45도 광대를 덮고 있던 살(연부조직)이 받쳐 주던 45도 광대뼈가 줄어들면서 중력에 의해 재배치되는 것입니다.', '옆광대만 넣는 15분 광대축소술에서는 볼처짐이 생기지 않습니다.'] },
  // 지역형(보일리 강남·압구정 질문 문장)
  'apgujeong-revision-rhinoplasty-what-to-check': { q: '압구정 코재수술, 병원을 고를 때 무엇을 봐야 하나요?', a: ['코재수술 병원을 고를 때 제가 권하는 기준은 세 가지입니다.', '의사의 수술 실력과 경험, 부작용의 가능성을 줄이는 철저한 위생 관리, 그리고 수술 뒤 오랜 시간이 흘러도 가족처럼 돌봐 주는지입니다.'] },
  'gangnam-contracted-nose-revision-surgeon': { q: '강남 구축코 재수술, 늑연골 수술은 원장이 직접 하나요?', a: ['저는 늑연골을 채취해서 코수술까지 전부 혼자서 하고, 마취와 봉합, 드레싱까지 모든 과정을 제가 책임집니다.', '구축코는 코 수술 후 시간이 지나면서 코끝이 위로 들려 올라가고 쪼그라드는 상태를 말합니다.'] },
  'sinsa-rhinoplasty-consultation-prep': { q: '신사역 근처 코성형, 상담 전에 무엇을 준비하나요?', a: ['상담 전에는 세 가지를 준비하시면 됩니다.', '이전에 받은 시술 기록, 숫자로 확인할 수 있는 질문, 그리고 가장 중요한 수술 목표 하나입니다.'] },
  'gangnam-alar-lowering-before-consultation': { q: '강남 콧구멍 성형, 비공내리기가 맞나요?', a: ['콧구멍을 가리고 싶어 비공내리기를 생각하고 오시는 분이 많지만, 콧구멍이 보이는 원인에 따라 맞는 수술이 다릅니다.', '콧구멍 위쪽이 올라간 M자 콧구멍이 비공내리기에 맞는 경우입니다.'] },
  'gangnam-rib-cartilage-rhinoplasty-harvest': { q: '강남 자가연골 코성형, 늑연골은 어떻게 채취하나요?', a: ['늑연골은 수면마취 상태에서 채취합니다.', '절개는 대부분 약 2cm, 손가락 끝 한 마디 길이이고, 연골을 얻고 상처를 닫기까지 15분 정도 걸립니다.'] },
  'gangnam-revision-rhinoplasty-removal-or-revision': { q: '강남 코재수술, 보형물 제거만 해도 되나요?', a: ['제거만 원하신다면 그렇게 해 드릴 수 있지만, 제거수술은 제거로 끝나는 수술이지 모양을 만드는 수술이 아닙니다.', '모양까지 챙기고 싶다면 그건 코재수술입니다.'] },
  'gangnam-rhinoplasty-natural-plan': { q: '강남 자연스러운 코성형, 어떻게 계획하나요?', a: ['코성형은 보통 코끝은 자기 몸에서 얻은 연골(자가연골)로 높이고, 콧대는 실리콘 같은 보형물로 높이는 구조로 이루어집니다.', '각각의 코 상태와 환자분의 요구에 맞는 재료가 있을 뿐이고, 같은 재료라도 어떻게 수술하느냐에 따라 결과가 달라집니다.'] },
  'quick-cheekbone-recovery': { q: '광대축소술 회복 기간은?', a: ['옆광대만 넣는 15분 광대축소술은 대부분 2~3일이면 화장으로 가릴 수 있는 정도가 되고, 45도 광대까지 줄이는 변형15분 광대축소술은 1~2주가 걸립니다.', '기본 붓기는 3개월까지 빠지고, 미세한 잔붓기는 1년에서 1년 6개월까지 빠지면서 광대가 더 작아 보입니다.'] },
  // 12/28 2차: 질문 그대로 가이드(초안) + 매부리코 첫 문단 보강
  'hump-nose-implant-or-not': { q: '매부리코 수술은 어떻게 하나요?', a: ['매부리코 수술방법은 크게 두 가지입니다.', '보형물 없이 자가연골만으로 교정하는 방법과, 보형물을 사용하는 방법입니다.', '상담에서 코를 진찰하고 충분히 의견을 나눠 정합니다.', '수술은 수면마취로 1시간 정도 걸리고, 기본 회복기간은 2주 정도로 생각하시면 됩니다.'] },
  'deviated-nose-correction-how': { q: '휜코 교정은 어떻게 하나요?', a: ['휜코 교정은 비중격 연골 위치를 이동시켜 코 끝을 얼굴 중심축에 맞추는 방식으로 합니다.', '대부분의 휜코는 안면중심축이 틀어진 것이 주된 원인이기 때문이고, 이 방법을 swing door technique 이라고 부릅니다.', '정면에서 콧대가 1자에 가까워지는 대신 비주가 휘어지거나 콧구멍 비대칭이 생기는 단점이 함께 따라옵니다.'] },
  'first-rhinoplasty-how-to-choose': { q: '첫 코성형 병원, 무엇을 보고 고르나요?', a: ['첫째, 의사의 수술 실력과 경험입니다.', '둘째, 철저한 위생 관리로 부작용의 가능성을 줄이고, 적어도 수술에서만큼은 모든 면에 철두철미한 의사입니다.', '셋째, 수술 후 오랜 시간이 흘러도 가족처럼 돌봐주는 의사입니다.'] },
  'gangnam-nose-focused-clinic-check': { q: '강남 코 중심 성형외과, 무엇을 확인하나요?', a: ['코 중심 병원을 찾으신다면 누가 수술하고 끝까지 보는지, 재수술과 어려운 코를 얼마나 다뤄 왔는지, 진단을 꼼꼼히 하는지, 어떤 코 수술을 하는지 네 가지를 확인해 보시길 권합니다.', '로코코성형외과는 성형외과 전문의인 제가 직접 수술하고, 제가 집도하는 코수술은 코재수술이 대략 80%, 코 첫수술이 대략 20% 정도 됩니다.'] },
};

// 12/28 2차: 대표페이지(1차)와 같은 '병원·수술 정보' 칸 (lp-info 스타일 공유). 원문 근거가 있는 줄만.
const INFO_COMMON = [
  ['집도', '<a href="../../about/">성형외과 전문의 김상호 원장</a> · 로코코성형외과'],
  ['위치', '서울 강남구 압구정 · 논현로 842 압구정빌딩 3층<br>압구정역 3번 출구 (신사역·논현역·신논현역·강남역에서도 지하철로) <a class="lp-info-src" href="../../about/location/">오시는 길</a>'],
];
const INFO_BOX = {
  'deviated-nose-correction-how': [
    ['수술 방법', '비중격 바닥을 옮겨 코끝을 얼굴 중심축에 맞춘 뒤 비중격연장이식', '/nose/column/532/'],
    ['마취', '수면마취 (매부리코·휜코 교정 사례)', '/nose/male/338/'],
  ],
  'first-rhinoplasty-how-to-choose': [
    ['진료', '100% 예약제', '/about/location/'],
    ['회복', '일반적인 코수술 기준 99%에서 2주, 1%에서 4주 이상', '/nose/column/556/'],
  ],
  'gangnam-nose-focused-clinic-check': [
    ['진료', '100% 예약제', '/about/location/'],
    ['원장 직접', '늑연골 채취부터 마취·봉합·드레싱까지', '/nose/revision/129/'],
  ],
  'rib-cartilage-side-effects': [
    ['마취', '수면마취', '/nose/rib-cartilage/359/'],
    ['채취 부위', '대부분 9번, 가끔 8번 늑연골', '/nose/rib-cartilage/359/'],
    ['흉터', '옆구리쪽 2cm 선상의 흉터, 시간이 지나면서 많이 흐려짐', '/nose/rib-cartilage/360/'],
    ['회복', '회복기간 2주 정도', '/nose/rib-cartilage/468/'],
  ],
};

function infoBoxHtml(post) {
  const rows = INFO_BOX[post.slug];
  if (!rows) return '';
  const tr = (a, b) => `<tr><th scope="row">${a}</th><td>${b}</td></tr>`;
  const extra = rows.map(([l, v, src]) => tr(esc(l), `${esc(v)} <a class="lp-info-src" href="../..${src}">원문</a>`));
  return `<section class="lp-info-sec" id="lp-info"><h2 class="lp-h3 lp-info-title">병원·수술 정보</h2><table class="lp-info">${INFO_COMMON.map(([a, b]) => tr(a, b)).join('')}${extra.join('')}</table></section>`;
}

function answerBoxHtml(post) {
  const box = ANSWER_BOX[post.slug];
  if (!box) return '';
  const plain = String(post.body || '').replace(/\*\*/g, '').replace(/\s+/g, ' ');
  if (!box.a.every(s => plain.includes(s))) return '';
  return `<div class="guide-answer"><p class="guide-answer-label">짧은 답</p><p class="guide-answer-q">${esc(box.q)}</p>${box.a.map(s => `<p>${esc(s)}</p>`).join('')}</div>`;
}

// '이어서 읽을 글': 같은 시술 글을 날짜순으로 둥글게 이어 다음 3편, 나머지는 같은 태그의 다른 시술 글로 채운다.
// 모든 글이 비슷한 수의 링크를 받게 하려는 것 (tools/guide_next_reads.mjs 가 기존 페이지에도 같은 함수를 씀)
export function nextReads(post, posts, count = 4) {
  const pathOf = (p) => (landingFor(p) || {}).path || '';
  const all = [post, ...posts.filter(o => o.slug !== post.slug)]
    .sort((a, b) => (b.date || '').localeCompare(a.date || '') || String(a.slug).localeCompare(String(b.slug)));
  const ring = (test) => {
    const list = all.filter(p => p.slug === post.slug || test(p));
    const i = list.findIndex(p => p.slug === post.slug);
    return [...list.slice(i + 1), ...list.slice(0, i)];
  };
  const same = ring(p => pathOf(p) === pathOf(post));
  const near = ring(p => p.tag === post.tag && pathOf(p) !== pathOf(post));
  const picked = [];
  for (const p of [...same.slice(0, count - 1), ...near, ...same, ...ring(() => true)]) {
    if (picked.length >= count) break;
    if (!picked.some(x => x.slug === p.slug)) picked.push(p);
  }
  return picked;
}

export function nextReadsHtml(items, root) {
  if (!items.length) return '';
  return `<div class="guide-sources guide-next">
          <p class="guide-sources-title">이어서 읽을 글</p>
          <ul>${items.map(p => `<li><a href="${root}${GUIDE.path}/${esc(p.slug)}/">${esc(p.title)}</a></li>`).join('')}</ul>
        </div>`;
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
  const schema = `[{"@context":"https://schema.org","@type":"MedicalWebPage","headline":"${titleJ}","description":"${descJ}","url":"${canonical}","image":"${esc(ogImage)}","datePublished":"${date}","dateModified":"${date}","inLanguage":"ko-KR","author":{"@type":"Physician","name":"김상호","honorificPrefix":"원장","medicalSpecialty":"PlasticSurgery","hasCredential":{"@type":"EducationalOccupationalCredential","name":"성형외과 전문의","credentialCategory":"성형외과 전문의"},"worksFor":{"@type":"MedicalBusiness","name":"로코코성형외과","url":"${SITE_BASE}"}},"publisher":{"@type":"MedicalBusiness","name":"로코코성형외과","url":"${SITE_BASE}","telephone":"02-2135-2702","address":{"@type":"PostalAddress","streetAddress":"논현로 842 (신사동 599) 압구정빌딩 3층","addressLocality":"강남구","addressRegion":"서울특별시","postalCode":"06025","addressCountry":"KR"},"areaServed":[{"@type":"AdministrativeArea","name":"서울특별시 강남구"},{"@type":"Place","name":"강남"},{"@type":"Place","name":"강남구 압구정"},{"@type":"Place","name":"강남 압구정"},{"@type":"Place","name":"강남구 신사동"},{"@type":"Place","name":"압구정역"},{"@type":"Place","name":"신사역"},{"@type":"Place","name":"논현역"},{"@type":"Place","name":"신논현역"},{"@type":"Place","name":"강남역"}]},"medicalAudience":{"@type":"MedicalAudience","audienceType":"Patient"},"specialty":"Plastic Surgery"},{"@context":"https://schema.org","@type":"BreadcrumbList","itemListElement":[{"@type":"ListItem","position":1,"name":"홈","item":"${SITE_BASE}/"},{"@type":"ListItem","position":2,"name":"${GUIDE.name}","item":"${SITE_BASE}/${GUIDE.path}/"},{"@type":"ListItem","position":3,"name":"${titleJ}","item":"${canonical}"}]}${faqJ}]`;

  const sources = (post.sources || []).filter(s => s && s.url);
  const sourcesHtml = sources.length
    ? `<div class="guide-sources">
          <p class="guide-sources-title">이 글은 아래 실제 케이스 글을 바탕으로 정리했습니다</p>
          <ul>${sources.map(s => `<li><a href="${esc(s.url)}">${esc(s.title || s.url)}</a></li>`).join('')}</ul>
        </div>`
    : '';

  const lp = landingFor(post);
  const sameLp = (o) => lp && landingFor(o) && landingFor(o).path === lp.path;
  // 본문 끝 '이어서 읽을 글' 4편. 최신 글만 고르면 옛 글로 가는 길이 끊겨서 돌아가며 고른다 (2026-12-31)
  const next = nextReads(post, others);
  const related = others.filter(o => o.slug !== post.slug && !next.some(n => n.slug === o.slug))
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
        ${answerBoxHtml(post)}${infoBoxHtml(post)}
        ${renderBody(post.body, post.title)}
        ${sourcesHtml}
        ${nextReadsHtml(next, root)}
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

  const schema = `[{"@context":"https://schema.org","@type":"CollectionPage","name":"${GUIDE.name}","description":"${jsonStr(GUIDE.listDescription)}","url":"${canonical}","inLanguage":"ko","publisher":{"@type":"MedicalBusiness","name":"로코코성형외과","url":"${SITE_BASE}","telephone":"02-2135-2702","address":{"@type":"PostalAddress","streetAddress":"논현로 842 (신사동 599) 압구정빌딩 3층","addressLocality":"강남구","addressRegion":"서울특별시","postalCode":"06025","addressCountry":"KR"},"areaServed":[{"@type":"AdministrativeArea","name":"서울특별시 강남구"},{"@type":"Place","name":"강남"},{"@type":"Place","name":"강남구 압구정"},{"@type":"Place","name":"강남 압구정"},{"@type":"Place","name":"강남구 신사동"},{"@type":"Place","name":"압구정역"},{"@type":"Place","name":"신사역"},{"@type":"Place","name":"논현역"},{"@type":"Place","name":"신논현역"},{"@type":"Place","name":"강남역"}]}},{"@context":"https://schema.org","@type":"BreadcrumbList","itemListElement":[{"@type":"ListItem","position":1,"name":"홈","item":"${SITE_BASE}/"},{"@type":"ListItem","position":2,"name":"${GUIDE.name}","item":"${canonical}"}]}]`;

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
