// ROCOCO JOURNAL — main.js

// 유입 경로(첫 방문) 기록 — 상담·예약 접수 때 어디서 왔는지 함께 보내려고 브라우저에만 저장.
// 이름·연락처 같은 개인정보는 없음: 이전 사이트 주소(도메인+경로), UTM 값, 처음 본 페이지.
// 규칙: 처음 값만 저장(90일 지나면 새로). 단, 저장된 값에 UTM이 없고 지금 UTM 주소로 들어오면 UTM 쪽으로 바꿈.
// 상담·예약 폼은 RococoSource.get()으로 꺼내 body.src로 보냄(채널 판단은 서버 api/_source.js).
(function () {
  var KEY = 'rococo_src', MAX_AGE = 90 * 24 * 3600 * 1000;
  function read() {
    try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { return null; }
  }
  function current() {
    var q = new URLSearchParams(location.search);
    var ref = '', internal = false, land = location.pathname;
    if (document.referrer) {
      try {
        var r = new URL(document.referrer);
        if (r.host === location.host) {
          // 사이트 안에서 넘어옴 = main.js가 없는 페이지(외국어 대표페이지 등)가 첫 페이지였던 경우.
          // 지금 주소에 UTM이 있으면 지금 페이지가 입구이므로 그대로 둠
          if (!q.get('utm_source')) {
            internal = true; land = r.pathname;
            if (r.searchParams.get('utm_source')) q = r.searchParams;   // 그 페이지 주소의 UTM 사용
          }
        } else {
          ref = r.host + r.pathname;   // 쿼리(검색어 등)는 버림
        }
      } catch (e) {}
    }
    var v = { ref: ref.slice(0, 200), land: land.slice(0, 200), t: Date.now() };
    if (internal) v.internal = 1;
    ['source', 'medium', 'campaign'].forEach(function (k) {
      var x = q.get('utm_' + k);
      if (x) v['u' + k[0]] = x.slice(0, 60);   // us·um·uc
    });
    return v;
  }
  var saved = read(), now = current();
  var stale = !saved || !saved.t || Date.now() - saved.t > MAX_AGE;
  if (stale || (!saved.us && now.us)) {
    try { localStorage.setItem(KEY, JSON.stringify(now)); } catch (e) {}
    saved = now;
  }
  window.RococoSource = {
    get: function () { return read() || saved; }
  };
})();

document.addEventListener('DOMContentLoaded', function () {

  // 헤더 정리 (페이지마다 헤더 HTML이 따로라 여기서 한 번에 처리 — 구조가 다르면 아무것도 안 함)
  // ① 수술후기+전후사진 → '후기·전후사진' 한 칸 ② 성형 가이드는 금색 강조(전후사진 버튼 자리)
  // ③ 로고 'Journal' 제거 ④ 언어 버튼 → 지구본 아이콘 + KO. 시술 분류(광대·코…)는 그대로 노출.
  (function () {
    var ul = document.querySelector('#gnb > ul');
    if (!ul) return;
    var items = [].slice.call(ul.children);
    function norm(h) { return (h || '').replace(/^(\.\.\/|\.\/|\/)+/, ''); }
    function first(li) { return li.querySelector(':scope > a'); }
    function find(path) {
      return items.filter(function (li) { var a = first(li); return a && norm(a.getAttribute('href')) === path; })[0];
    }
    var guide = find('guide/');
    var reviews = items.filter(function (li) { return li.querySelector(':scope > a.btn-gold-outline'); })[0];
    var cases = items.filter(function (li) { return li.querySelector(':scope > a.btn-gold'); })[0];
    var about = find('about/');
    if (guide && reviews && cases && about) {
      var proof = document.createElement('li');
      proof.className = 'has-sub gnb-proof';
      var pa = document.createElement('a');
      pa.href = '#';
      pa.textContent = '후기·전후사진';
      // 이 칸 자체는 이동하지 않는 묶음 메뉴 (모바일은 아래 공통 핸들러, 데스크톱 터치는 여기서 토글)
      pa.addEventListener('click', function (e) {
        e.preventDefault();
        if (window.innerWidth > 768) proof.classList.toggle('hover-open');
      });
      proof.appendChild(pa);
      var proofSub = document.createElement('ul');
      proofSub.className = 'sub-menu';
      [reviews, cases].forEach(function (li) {
        first(li).className = '';
        proofSub.appendChild(li);
      });
      proof.appendChild(proofSub);

      first(guide).className = 'btn-gold';
      guide.className = 'gnb-guide';
      ul.insertBefore(proof, about);
    }
    document.getElementById('gnb').classList.add('nav-ready');

    var logoSub = document.querySelector('.logo .logo-sub');
    if (logoSub && logoSub.textContent.trim() === 'Journal') logoSub.remove();

    var langBtn = document.getElementById('langBtn');
    if (langBtn) {
      var code = (document.documentElement.lang || 'ko').slice(0, 2).toUpperCase();
      langBtn.classList.add('lang-btn--globe');
      langBtn.setAttribute('aria-label', 'Language');
      langBtn.innerHTML = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.6 2.7 3.9 5.7 3.9 9s-1.3 6.3-3.9 9c-2.6-2.7-3.9-5.7-3.9-9S9.4 5.7 12 3z"/></svg><span>' + code + '</span>';
    }
  })();

  // 모바일 메뉴 토글
  const toggle = document.getElementById('navToggle');
  const gnb = document.getElementById('gnb');
  const overlay = document.getElementById('gnbOverlay');
  const closeBtn = document.getElementById('gnbClose');

  function openMenu() {
    gnb.classList.add('open');
    if (overlay) overlay.classList.add('open');
    toggle.setAttribute('aria-label', '메뉴 닫기');
    document.body.style.overflow = 'hidden';
  }

  function closeMenu() {
    gnb.classList.remove('open');
    if (overlay) overlay.classList.remove('open');
    toggle.setAttribute('aria-label', '메뉴 열기');
    document.body.style.overflow = '';
  }

  if (toggle && gnb) {
    toggle.addEventListener('click', function () {
      gnb.classList.contains('open') ? closeMenu() : openMenu();
    });
  }
  if (closeBtn) closeBtn.addEventListener('click', closeMenu);
  if (overlay) overlay.addEventListener('click', closeMenu);

  // 모바일 서브메뉴 토글 (화살표 회전 + max-height 슬라이드)
  const hasSubItems = document.querySelectorAll('.has-sub > a');
  hasSubItems.forEach(function (link) {
    link.addEventListener('click', function (e) {
      if (window.innerWidth <= 768) {
        e.preventDefault();
        const li = this.parentElement;
        const sub = this.nextElementSibling;
        const isOpen = li.classList.contains('sub-open');
        // 같은 단계의 다른 열린 서브메뉴 닫기 (바깥 묶음 메뉴는 그대로 둠)
        li.parentElement.querySelectorAll(':scope > .has-sub.sub-open').forEach(function (el) {
          el.classList.remove('sub-open');
          const s = el.querySelector(':scope > .sub-menu');
          if (s) s.classList.remove('open');
        });
        if (!isOpen) {
          li.classList.add('sub-open');
          if (sub) sub.classList.add('open');
        }
      }
    });
  });

  // 스크롤 시 헤더 그림자
  const header = document.getElementById('header');
  if (header) {
    window.addEventListener('scroll', function () {
      header.style.boxShadow = window.scrollY > 20
        ? '0 2px 20px rgba(0,0,0,0.06)' : 'none';
    });
  }

  // 본문 이미지 클릭 시 원본 크기로 펼치기/접기
  document.querySelectorAll('.article-content img').forEach(function (img) {
    img.addEventListener('click', function () {
      img.classList.toggle('expanded');
    });
  });

  // 이미지 lazy load fallback
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          const img = entry.target;
          if (img.dataset.src) img.src = img.dataset.src;
          observer.unobserve(img);
        }
      });
    });
    document.querySelectorAll('img[loading="lazy"]').forEach(function (img) {
      observer.observe(img);
    });
  }

  // 스크롤 리빌 — .reveal/.reveal-left/.reveal-right 요소가 화면에 들어오면 나타남
  const revealEls = document.querySelectorAll('.reveal, .reveal-left, .reveal-right');
  if (revealEls.length) {
    if ('IntersectionObserver' in window) {
      const revealObserver = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            revealObserver.unobserve(entry.target);
          }
        });
      }, { threshold: 0.15, rootMargin: '0px 0px -40px 0px' });
      revealEls.forEach(function (el) { revealObserver.observe(el); });
    } else {
      revealEls.forEach(function (el) { el.classList.add('is-visible'); });
    }
  }

  // 헤더 회원 메뉴: 로그인 전 "로그인"(회원가입은 로그인 페이지 안), 로그인 후 "이름님 · 로그아웃"
  // (페이지마다 헤더 HTML이 따로라 1400여 개를 고치는 대신 여기서 한 번에 붙임)
  (function () {
    var list = document.querySelector('#gnb > ul');
    if (!list) return;
    // 이 스크립트 경로에서 사이트 루트까지의 상대 경로를 구함 (페이지 깊이와 무관)
    var scriptEl = document.querySelector('script[src$="js/main.js"]');
    if (!scriptEl) return;
    var root = scriptEl.getAttribute('src').replace(/js\/main\.js.*$/, '');
    var returnQ = '?return=' + encodeURIComponent(location.pathname);

    var name = null;
    try {
      var t = localStorage.getItem('rococo_member_token');
      if (t) {
        var payload = JSON.parse(atob(t.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
        if (payload.exp && Date.now() < payload.exp * 1000) {
          name = localStorage.getItem('rococo_member_name') || '회원';
        }
      }
    } catch (e) {}

    var li = document.createElement('li');
    li.className = 'gnb-member';
    if (name !== null) {
      var me = document.createElement('a');
      me.href = root + 'member/account/';
      me.textContent = name + '님';
      var out = document.createElement('button');
      out.type = 'button';
      out.textContent = '로그아웃';
      out.addEventListener('click', function () {
        try {
          localStorage.removeItem('rococo_member_token');
          localStorage.removeItem('rococo_member_name');
        } catch (e) {}
        location.reload();
      });
      li.appendChild(me);
      li.appendChild(out);
    } else {
      var login = document.createElement('a');
      login.href = root + 'member/login/' + returnQ;
      login.textContent = '로그인';
      li.appendChild(login);
    }
    list.appendChild(li);
  })();

  // 상담 연결 — ① 모바일 하단 고정 바(전화·카톡) ② 기사 본문 끝 상담 박스
  // 한국어 페이지만. 관리자·회원 페이지 제외. style.css를 건드리지 않으려고 스타일은 여기서 넣음.
  (function () {
    var lang = (document.documentElement.lang || 'ko').slice(0, 2).toLowerCase();
    if (lang !== 'ko') return;
    if (/^\/(admin|member)\//.test(location.pathname)) return;

    var TEL = '02-2135-2702';
    var KAKAO = 'https://pf.kakao.com/_xdBpRl';

    // 클릭 수 측정 (GA4)
    function track(name) {
      try { if (typeof gtag === 'function') gtag('event', name, { page_path: location.pathname }); } catch (e) {}
    }

    var css = document.createElement('style');
    css.textContent =
      '.cta-bar{display:none}' +
      '@media (max-width:768px){' +
        '.cta-bar{display:flex;position:fixed;left:0;right:0;bottom:0;z-index:1000;gap:8px;' +
          'padding:8px 12px calc(8px + env(safe-area-inset-bottom,0px));background:rgba(255,255,255,.97);' +
          'border-top:1px solid #e5e5e5;box-shadow:0 -4px 16px rgba(0,0,0,.06)}' +
        '.cta-bar a{flex:1;display:flex;align-items:center;justify-content:center;gap:6px;height:48px;' +
          'border-radius:6px;font-size:15px;font-weight:800;text-decoration:none;font-family:var(--font-main)}' +
        '.cta-bar .cta-tel{background:#111;color:#fff}' +
        '.cta-bar .cta-kakao{background:#FEE500;color:#3C1E1E}' +
        'body.has-cta-bar{padding-bottom:calc(64px + env(safe-area-inset-bottom,0px))}' +
        'body.has-cta-bar .kakao-float{display:none}' +
      '}' +
      '.cta-box{margin:3rem 0 1rem;padding:1.5rem 1.25rem;border:1px solid #e3d6c4;border-radius:6px;background:#faf7f2;text-align:center}' +
      '.cta-box-title{margin:0 0 .35rem;font-size:1.05rem;font-weight:800;color:#111}' +
      '.cta-box-desc{margin:0 0 1rem;font-size:.88rem;color:#666}' +
      '.cta-box-btns{display:flex;flex-wrap:wrap;gap:8px;justify-content:center}' +
      '.cta-box-btns a{display:inline-flex;align-items:center;gap:6px;padding:.7rem 1.2rem;border-radius:6px;' +
        'font-size:.95rem;font-weight:800;text-decoration:none}' +
      '.cta-box-btns .cta-tel{background:#111;color:#fff}' +
      '.cta-box-btns .cta-kakao{background:#FEE500;color:#3C1E1E}' +
      '.cta-inline-btns{justify-content:flex-start;margin-bottom:1rem}';
    document.head.appendChild(css);

    var ICON_TEL = '<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M6.6 10.8a15.1 15.1 0 006.6 6.6l2.2-2.2a1 1 0 011-.25 11.4 11.4 0 003.6.57 1 1 0 011 1V20a1 1 0 01-1 1A17 17 0 013 4a1 1 0 011-1h3.5a1 1 0 011 1c0 1.25.2 2.45.57 3.6a1 1 0 01-.25 1z"/></svg>';
    var ICON_KAKAO = '<svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 3C6.5 3 2 6.6 2 11c0 2.8 1.9 5.3 4.7 6.7l-1 3.6c-.1.3.3.6.6.4l4.2-2.8c.5.1 1 .1 1.5.1 5.5 0 10-3.6 10-8S17.5 3 12 3z"/></svg>';

    function telLink(label) {
      var a = document.createElement('a');
      a.href = 'tel:' + TEL;
      a.className = 'cta-tel';
      a.innerHTML = ICON_TEL + '<span>' + label + '</span>';
      a.addEventListener('click', function () { track('click_call'); });
      return a;
    }
    function kakaoLink(label) {
      var a = document.createElement('a');
      a.href = KAKAO;
      a.target = '_blank';
      a.rel = 'noopener';
      a.className = 'cta-kakao';
      a.innerHTML = ICON_KAKAO + '<span>' + label + '</span>';
      a.addEventListener('click', function () { track('click_kakao'); });
      return a;
    }

    // ① 모바일 하단 바 (768px 이하에서만 보임)
    var bar = document.createElement('div');
    bar.className = 'cta-bar';
    bar.setAttribute('role', 'navigation');
    bar.setAttribute('aria-label', '상담 연결');
    bar.appendChild(telLink('전화 상담'));
    bar.appendChild(kakaoLink('카톡 상담'));
    document.body.appendChild(bar);
    document.body.classList.add('has-cta-bar');

    // 기존 동그란 카톡 버튼도 클릭 수 측정
    [].forEach.call(document.querySelectorAll('.kakao-float'), function (a) {
      a.addEventListener('click', function () { track('click_kakao'); });
    });

    // ② 기사 본문 끝 상담 연결 (본문이 있는 페이지만)
    //   기존 '○○에 대해 더 궁금한 점이 있으신가요?' 박스(.inline-cta)가 있으면 그 안에 전화·카톡 버튼을 합침
    //   (박스가 두 개 연달아 보이지 않게). 없을 때만 새 상담 박스를 붙임.
    var content = document.querySelector('.article-content');
    var inlineCta = content && content.querySelector('.inline-cta');
    if (inlineCta) {
      var row = document.createElement('div');
      row.className = 'cta-box-btns cta-inline-btns';
      row.appendChild(telLink(TEL));
      row.appendChild(kakaoLink('카톡 상담'));
      var oldLink = inlineCta.querySelector('.inline-cta-btn');
      inlineCta.insertBefore(row, oldLink || null);
    } else if (content) {
      var box = document.createElement('div');
      box.className = 'cta-box';
      box.innerHTML = '<p class="cta-box-title">상담 문의</p>' +
        '<p class="cta-box-desc">로코코성형외과 · 전화 또는 카카오톡으로 문의하실 수 있습니다.</p>';
      var btns = document.createElement('div');
      btns.className = 'cta-box-btns';
      btns.appendChild(telLink(TEL));
      btns.appendChild(kakaoLink('카톡 상담'));
      box.appendChild(btns);
      content.appendChild(box);
    }
  })();

  // 회원 로그인 상태 표시줄은 main.js가 아니라 각 페이지에 인라인으로 들어있음
  // (별도 파일이라 캐시되면 표시줄만 안 뜨는 문제가 있었음 — review_utils.mjs의 MEMBER_BAR 참고)

});
