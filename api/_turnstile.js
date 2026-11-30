// 클라우드플레어 턴스타일(캡차) 서버 확인 — 상담·예약 접수 전에 호출.
// 파일 이름이 _ 로 시작해 Vercel 서버 기능(12개 한도)으로 세지 않음.
//
// 켜는 순서: ① js/captcha.js 의 SITEKEY 입력·배포(화면에 캡차가 뜸) → ② Vercel 환경변수
// TURNSTILE_SECRET 입력. 비밀키가 없으면 확인을 건너뜀(①만 된 상태에서도 폼이 막히지 않게).
import crypto from 'node:crypto';

export async function verifyTurnstile(token, ip) {
  const secret = process.env.TURNSTILE_SECRET;
  if (!secret) return { ok: true, skipped: true };
  if (!token) return { ok: false, reason: 'missing' };
  try {
    const body = new URLSearchParams({ secret, response: token });
    if (ip) body.set('remoteip', ip);
    const r = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST', body, signal: AbortSignal.timeout(8000)
    });
    const d = await r.json();
    return d.success ? { ok: true, hostname: d.hostname } : { ok: false, reason: (d['error-codes'] || []).join(',') };
  } catch (e) {
    // 클라우드플레어 장애 때 상담이 막히지 않도록 통과시키고 기록만 남김(나머지 스팸 차단은 그대로 작동)
    console.error('turnstile verify error:', e.message);
    return { ok: true, skipped: true };
  }
}

// 본원(rococops.com, PHP 5) 퀵상담용 확인표 — PHP가 바깥 HTTPS 요청을 못 해도 되게,
// 이 서버가 캡차를 확인하고 HMAC 서명한 짧은 확인표를 돌려주면 PHP는 서명만 계산해 비교함.
// 형식: "만료시각(초).서명"  서명 = HMAC-SHA256(RBO_CAPTCHA_SECRET, "만료시각|휴대폰숫자")
export function makeTicket(phone) {
  const key = process.env.RBO_CAPTCHA_SECRET;
  if (!key) return null;
  const exp = Math.floor(Date.now() / 1000) + 10 * 60;
  const digits = String(phone || '').replace(/\D/g, '');
  const sig = crypto.createHmac('sha256', key).update(`${exp}|${digits}`).digest('hex');
  return `${exp}.${sig}`;
}
