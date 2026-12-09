// ROCOCO JOURNAL — source.js
// 유입 경로(첫 방문) 기록 — 한국어 페이지는 main.js가 이 파일을 불러오고, 외국어 페이지(main.js 없음)는 직접 불러옴.
// 상담·예약 접수 때 어디서 왔는지 함께 보내려고 브라우저에만 저장.
// 이름·연락처 같은 개인정보는 없음: 이전 사이트 주소(도메인+경로), UTM 값, 처음 본 페이지.
// 규칙: 처음 값만 저장(90일 지나면 새로). 단, 저장된 값에 UTM이 없고 지금 UTM 주소로 들어오면 UTM 쪽으로 바꿈.
// 상담·예약 폼은 RococoSource.get()으로 꺼내 body.src로 보냄(채널 판단은 서버 api/_source.js).
(function () {
  if (window.RococoSource) return;   // 두 번 불러와도 한 번만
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

  // 문의 버튼 클릭 기록 — 종류(line·wechat·email·phone·instagram·kakao·whatsapp)와 지금 페이지, 첫 방문 값만 보냄.
  // 전화번호·LINE ID·메일 주소 같은 링크 값은 보내지 않음. 서버: api/track.js(type=click) → contact_clicks 표
  function kindOf(href) {
    var h = (href || '').toLowerCase();
    if (h.indexOf('tel:') === 0) return 'phone';
    if (h.indexOf('mailto:') === 0) return 'email';
    if (/^https?:\/\/([a-z0-9-]+\.)*line\.me\//.test(h) || /^https?:\/\/lin\.ee\//.test(h)) return 'line';
    if (/^https?:\/\/([a-z0-9-]+\.)*wechat\.com\//.test(h) || h.indexOf('weixin://') === 0) return 'wechat';
    if (/^https?:\/\/([a-z0-9-]+\.)*instagram\.com\//.test(h)) return 'instagram';
    if (/^https?:\/\/pf\.kakao\.com\//.test(h)) return 'kakao';
    if (/^https?:\/\/(wa\.me|api\.whatsapp\.com)\//.test(h)) return 'whatsapp';
    return null;
  }
  document.addEventListener('click', function (e) {
    var a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
    var kind = a && kindOf(a.getAttribute('href'));
    if (!kind) return;
    var body = JSON.stringify({ type: 'click', kind: kind, path: location.pathname, src: window.RococoSource.get() });
    var url = 'https://rococo-journal-api.vercel.app/api/track';
    // 페이지를 떠나도 전송되도록 sendBeacon(text/plain이라 CORS 사전 요청 없음)
    try {
      if (navigator.sendBeacon && navigator.sendBeacon(url, new Blob([body], { type: 'text/plain' }))) return;
    } catch (err) {}
    try { fetch(url, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: body, keepalive: true }).catch(function () {}); } catch (err) {}
  }, true);
})();
