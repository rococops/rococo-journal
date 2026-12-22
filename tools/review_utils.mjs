// 후기 관련 생성 스크립트(build_reviews.mjs, build_reviews_hub.mjs) 공용 유틸
export const PHOTO_BASE = 'https://rococops.com/files/postscript/attach';

// 익명화: 흔한 한국 성씨로 시작하는 순한글 3자(성+이름2자)만 실명으로 간주, 가운데 글자만 마스킹.
// 나머지(닉네임/영문/숫자/2·4자 등)는 원본 그대로 사용 — 사용자 확인: "흔한 한국성씨 3자일경우만 간주해 가운데글자만 마스킹"
const SURNAMES = new Set(['김','이','박','최','정','강','조','윤','장','임','한','오','서','신','권','황','안','송','전','홍','유','고','문','양','손','배','백','허','남','심','노','하','곽','성','차','주','우','구','나','민','진','지','엄','채','원','천','방','공','현','함','변','염','여','추','도','소','석','선','설','마','길','위','표','명','기','반','왕','금','옥','육','인','맹','제','계','피','연','국','예','경','봉','사','어','두','감','판','단','갈','좌','편','부','간','매','상','시','목','형']);

function isRealName3(name) {
  return /^[가-힣]{3}$/.test(name) && SURNAMES.has(name[0]);
}

export function maskName(name) {
  if (!name) return '고객';
  name = name.trim();
  if (!name) return '고객';
  if (isRealName3(name)) return name[0] + '0' + name[2];
  return name;
}

export function esc(s) {
  return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

// 수술후기 열람 게이트.
//
// 2026-11-30부터 후기 본문은 페이지 HTML에 없음. 개별 후기 페이지에는 빈 자리
// (<div class="paywalled" data-review="번호">)만 있고, 로그인한 회원의 토큰을 서버
// (api/member?action=review-body)가 서명·회원 여부까지 확인한 뒤에만 본문을 내려줌.
// 그래서 소스 보기·가짜 토큰으로는 본문을 볼 수 없음. 목록 페이지는 제목·앞부분만 있어
// 예전처럼 화면에서만 흐리게 가림.
//
// 로그인 페이지로 튕기지 않는 이유: 구글이 noindex 로그인 페이지로 리디렉션된 것으로 보고
// 후기 페이지를 색인에서 빼기 때문(구글 공식 페이월 방식 유지, data-nosnippet).
export const MEMBER_API = 'https://rococo-journal-api.vercel.app/api/member';

const GATE_MSG = {
  title: '수술후기는 회원만 열람하실 수 있습니다',
  desc: '실제 환자분들이 직접 남기신 후기입니다.<br>카카오·네이버로 로그인하면 전체를 볼 수 있습니다.'
};
export const CASES_MSG = {
  title: '전후사진은 회원만 보실 수 있습니다',
  desc: '실제 환자분들의 수술 전후 사진입니다.<br>카카오·네이버로 로그인하면 전체를 볼 수 있습니다.'
};
export const MEMBER_GATE = (root, msg = GATE_MSG) => `<script>
(function(){
  var t = null;
  try {
    t = localStorage.getItem('rococo_member_token');
    if (t) {
      var payload = JSON.parse(atob(t.split('.')[1].replace(/-/g,'+').replace(/_/g,'/')));
      if (!payload.exp || Date.now() >= payload.exp * 1000) { localStorage.removeItem('rococo_member_token'); t = null; }
    }
  } catch(e) { t = null; }
  function notice(target){
    if (document.documentElement.className.indexOf('review-locked') < 0) document.documentElement.className += ' review-locked';
    var box = document.createElement('div');
    box.className = 'paywall-notice';
    box.innerHTML = '<p class="paywall-title">${msg.title}</p>'
      + '<p class="paywall-desc">${msg.desc}</p>'
      + '<a class="paywall-btn" href="${root}member/login/?return=' + encodeURIComponent(location.pathname) + '">카카오·네이버로 로그인</a>';
    if (Number(target.getAttribute('data-review')) < 0) {
      // 목록(후기 목록·전후사진 모음): 흐린 가짜 목록을 깔고 그 위에 로그인 안내를 띄움.
      // 가짜 목록은 기본 썸네일(모델 사진)과 일반 문구뿐 — 환자 사진·실제 후기는 들어가지 않음
      var stage = document.createElement('div');
      stage.className = 'paywall-stage';
      target.parentNode.insertBefore(stage, target);
      stage.appendChild(target);
      if (!target.children.length) target.innerHTML = decoy(); // 공개 목록(모자이크)이 없을 때만 가짜 목록
      box.className += ' paywall-overlay';
      stage.appendChild(box);
      return;
    }
    target.parentNode.insertBefore(box, target);
  }
  function decoy(){
    var cases = /\\/cases\\//.test(location.pathname);
    var T = ['7-2','7-3','7-4','7-5','7-6','7-7','7-8','7-9','7-1','7-3','7-5','7-7'];
    var N = ['코재수술','매부리코','눈매교정','광대축소','이마거상','콧볼축소','안면거상','쌍꺼풀'];
    var h = '';
    for (var i = 0; i < 12; i++) {
      var img = '${root}images/thumbnails/' + T[i] + '.jpg';
      h += cases
        ? '<div class="card"><div class="card-img"><img src="' + img + '" alt=""></div><div class="card-body"><p class="card-title">' + N[i % 8] + ' 수술 전후 케이스</p><p class="card-desc">수술 전후 사진과 원장 설명</p></div></div>'
        : '<div class="review-row"><div class="review-row-thumb"><img src="' + img + '" alt=""></div><div class="review-row-body"><p class="review-row-title">' + N[i % 8] + ' 수술 후기</p><p class="review-row-desc">실제 환자분이 직접 남기신 후기</p><p class="review-row-meta">회원 전용</p></div></div>';
    }
    return '<div class="paywall-decoy ' + (cases ? 'card-grid' : 'review-list review-list-cols') + '" aria-hidden="true">' + h + '</div>';
  }
  if (!t) document.documentElement.className += ' review-locked';
  document.addEventListener('DOMContentLoaded', function(){
    var target = document.querySelector('.paywalled');
    if (!target) return;
    var num = target.getAttribute('data-review');
    if (!t) { notice(target); return; }
    if (!num) return;
    target.innerHTML = '<p class="paywall-loading">후기를 불러오는 중입니다…</p>';
    fetch('https://rococo-journal-api.vercel.app/api/member?action=review-body', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + t },
      body: JSON.stringify({ num: num })
    }).then(function(r){ return r.json().then(function(d){ return { ok: r.ok, status: r.status, d: d }; }); })
      .then(function(res){
        if (res.ok && res.d.html) {
          target.innerHTML = res.d.html;
          var ev; try { ev = new Event('rococo-review-loaded'); } catch(e) { ev = document.createEvent('Event'); ev.initEvent('rococo-review-loaded', false, false); }
          document.dispatchEvent(ev);
          return;
        }
        if (res.status === 401) {
          localStorage.removeItem('rococo_member_token');
          localStorage.removeItem('rococo_member_name');
          target.innerHTML = '';
          notice(target);
          return;
        }
        target.innerHTML = '<p class="paywall-loading">후기를 불러오지 못했습니다. 잠시 뒤 새로고침해 주세요.</p>';
      }).catch(function(){
        target.innerHTML = '<p class="paywall-loading">후기를 불러오지 못했습니다. 잠시 뒤 새로고침해 주세요.</p>';
      });
  });
})();
</script>`;

// 로그인 상태 표시줄 — 게이트 통과한 회원 페이지 상단에 삽입.
// 동작 스크립트를 main.js가 아니라 여기에 직접 인라인으로 넣음: main.js는 별도 파일이라
// 브라우저/CDN에 이전 버전으로 캐시되면 표시줄만 안 뜨는 문제가 실제로 발생했음.
export const MEMBER_BAR = (root) => `<style>
/* 헤더가 fixed라 표시줄이 그 밑에 깔려 안 보이는 문제 방지 — style.css가 캐시돼도
   위치는 항상 맞도록 여기 인라인으로 둠 */
.member-bar { margin-top: var(--header-h, 60px); }
.member-bar:not([hidden]) ~ .article-hero { margin-top: 0; }
</style>
<div class="member-bar" id="memberBar" hidden>
  <span id="memberBarName"></span>
  <a href="${root}member/account/">내 정보</a>
  <button type="button" id="memberLogoutBtn">로그아웃</button>
</div>
<script>
(function(){
  var bar = document.getElementById('memberBar');
  if (!bar) return;
  try {
    var t = localStorage.getItem('rococo_member_token');
    if (t) {
      var raw = atob(t.split('.')[1].replace(/-/g,'+').replace(/_/g,'/'));
      // atob는 바이트 단위라 한글(멀티바이트 UTF-8)이 깨짐 — %XX로 풀어서 다시 디코딩
      var payload = JSON.parse(decodeURIComponent(raw.split('').map(function(c){
        return '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2);
      }).join('')));
      if (payload.exp && Date.now() < payload.exp * 1000) {
        var name = localStorage.getItem('rococo_member_name') || payload.name || '회원';
        document.getElementById('memberBarName').textContent = name + '님';
        bar.hidden = false;
      }
    }
  } catch(e) {}
  var btn = document.getElementById('memberLogoutBtn');
  if (btn) btn.addEventListener('click', function(){
    localStorage.removeItem('rococo_member_token');
    localStorage.removeItem('rococo_member_name');
    location.reload();
  });
})();
</script>`;

export const FOOTER = (root) => `<footer class="site-footer">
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
</a>`;

// ── 후기 목록 잠금 (2026-12-03) ──
// 목록(제목·미리보기·환자 사진 썸네일)도 로그인한 회원만 서버에서 받아 보게 함.
// 목록 본문은 review_bodies 표에 음수 번호(목록 경로로 계산, 항상 같은 값)로 넣고,
// 페이지에는 <div class="paywalled" data-review="음수"> 자리만 남김.
// 더보기·분류 스크립트는 본문이 들어온 뒤(rococo-review-loaded) 시작하게 감쌈.
export function listId(relPath) {
  let h = 2166136261;
  for (const ch of relPath) { h ^= ch.codePointAt(0); h = Math.imul(h, 16777619) >>> 0; }
  return -((h % 2000000000) + 1);
}
const LIST_RE = /<div class="paywalled" data-nosnippet>\r?\n(\s*<div class="review-list[\s\S]*?id="loadMoreReviews"[\s\S]*?<\/div>)\r?\n\s*<\/div>/;
// 스크립트 하나 안에서만 찾음(</script>를 넘지 않게) — 넘으면 앞의 로그인 게이트까지 감싸 버림
const PAGER_RE = /(<script>\s*)\(function\(\)\{((?:(?!<\/script>)[\s\S])*?getElementById\('review-list'\)(?:(?!<\/script>)[\s\S])*?)\}\)\(\);(\s*<\/script>)/;
// relPath 예: 'reviews/index.html', 'nose/hump/reviews/index.html'
// mosaic(src) → 공개 목록에 넣을 모자이크 사진 주소. 공개 목록은 실제 제목·링크(검색 노출용)에 사진만 모자이크.
export function lockList(html, relPath, mosaic = null) {
  const id = listId(relPath);
  let body = null;
  html = html.replace(LIST_RE, (m, inner) => {
    body = { num: id, html: inner.trim() };
    return mosaic ? `<div class="paywalled paywall-list" data-nosnippet data-review="${id}">
${publicList(inner, mosaic)}
    </div>` : `<div class="paywalled" data-nosnippet data-review="${id}"></div>`;
  });
  if (!html.includes('rococo-review-loaded')) {
    html = html.replace(PAGER_RE, (m, a, inner, b) => `${a}(function(){function init(){${inner}}
if (document.getElementById('review-list')) init();
document.addEventListener('rococo-review-loaded', init);
})();${b}`);
  }
  return { html, body };
}

// ── 전후사진 모음(cases/index.html) 잠금 (2026-12-03 대표: 전후사진·수술후기 페이지는 로그인해야 보이게) ──
// 케이스 카드 묶음을 서버로 옮기고, 화면에서만 가리던 예전 잠금(앞 12개 공개)을 서버 게이트로 바꿈.
// build_pages.py 가 다시 만들어도 lock_reviews.mjs --lock-all 로 다시 잠김.
const CASES_GRID_RE = /<div class="card-grid" id="case-grid">\n[\s\S]*?\n    <\/div>(?=\n  <\/div>\n<\/section>)/;
const CASES_OLD_LOCK_RE = /<script>\n\/\/ 전체 케이스 잠금[\s\S]*?<\/script>/;
const CASES_SORT_RE = /<script>\n\(function\(\) \{\n  var grid = document\.getElementById\('case-grid'\);((?:(?!<\/script>)[\s\S])*?)\n\}\)\(\);\n<\/script>/;
export function lockCases(html, relPath = 'cases/index.html', mosaic = null) {
  if (html.includes('paywall-list')) return { html, body: null }; // 이미 잠금
  const id = listId(relPath);
  let body = null;
  html = html.replace(CASES_GRID_RE, m => {
    body = { num: id, html: m };
    return mosaic ? `<div class="paywalled paywall-list" data-nosnippet data-review="${id}">
${publicList(m, mosaic)}
    </div>` : `<div class="paywalled" data-nosnippet data-review="${id}"></div>`;
  });
  if (!body) return { html, body };
  html = html.replace(CASES_OLD_LOCK_RE, () => MEMBER_GATE('../', CASES_MSG));
  html = html.replace(CASES_SORT_RE, (m, inner) => `<script>
(function() {function init(){
  var grid = document.getElementById('case-grid');${inner}
}
if (document.getElementById('case-grid')) init();
document.addEventListener('rococo-review-loaded', init);
})();
</script>`);
  return { html, body };
}

// 공개 목록: 사진 주소만 모자이크로 바꿈(기본 썸네일은 그대로). 로그인하면 서버의 실제 목록으로 바뀜
function publicList(inner, mosaic) {
  return inner.replace(/(<img\b[^>]*?\bsrc=")([^"]+)(")/g, (m, a, src, c) => a + (/images\/thumbnails\//.test(src) ? src : mosaic(src)) + c);
}
