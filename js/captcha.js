// 클라우드플레어 턴스타일(캡차) — 저널 상담·예약 폼 공용.
// SITEKEY는 공개용 키(화면에 노출돼도 됨). 비어 있으면 캡차를 띄우지 않고 폼은 예전처럼 동작.
(function () {
  var SITEKEY = '0x4AAAAAAGZYWuAbGkFkGxHy';
  var widgetId = null, pending = [];

  window.RococoCaptcha = {
    enabled: !!SITEKEY,
    mount: function (el) {
      if (!SITEKEY || !el) return;
      pending.push(el);
      if (!document.getElementById('cf-turnstile-js')) {
        window.__rococoTurnstileReady = function () {
          pending.forEach(function (target) {
            widgetId = window.turnstile.render(target, { sitekey: SITEKEY, language: 'ko', theme: 'light' });
          });
          pending = [];
        };
        var s = document.createElement('script');
        s.id = 'cf-turnstile-js';
        s.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit&onload=__rococoTurnstileReady';
        s.async = true; s.defer = true;
        document.head.appendChild(s);
      }
    },
    token: function () {
      if (!SITEKEY || !window.turnstile || widgetId === null) return '';
      return window.turnstile.getResponse(widgetId) || '';
    },
    // 토큰은 한 번만 쓸 수 있어서 접수 실패 뒤에는 새로 받아야 함
    reset: function () {
      if (window.turnstile && widgetId !== null) window.turnstile.reset(widgetId);
    }
  };
})();
