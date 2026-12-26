import { createClient } from '@supabase/supabase-js';
import { cleanSource } from './_source.js';   // 첫 방문 값 → 채널

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY);
// 로봇 판정(12/26): rococops 새 서버 app/traffic.php TRAFFIC_BOT 과 같은 기준. UA는 판정에만 쓰고 저장하지 않음(IP도 저장 안 함)
const BOT_RE = /bot|crawl|spider|slurp|preview|headless|lighthouse|monitor|curl|wget|python|java\/|go-http|facebookexternalhit|yeti|daum/i;

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  // 문의 버튼 클릭은 sendBeacon(text/plain)으로 와서 body가 문자열일 수 있음
  let body = req.body || {};
  if (typeof body === 'string') { try { body = JSON.parse(body); } catch (e) { body = {}; } }
  if (body.type === 'click') return trackClick(body, res);

  const { path, referrer } = body;
  if (!path || typeof path !== 'string') {
    return res.status(400).json({ error: 'path가 필요합니다.' });
  }

  const { error } = await supabase
    .from('pageviews')
    .insert({
      path: path.slice(0, 500),
      referrer: (referrer || '').slice(0, 500),
      is_bot: (() => { const ua = String(req.headers['user-agent'] || ''); return ua === '' || BOT_RE.test(ua); })(),
    });

  if (error) console.error('Supabase insert error:', error);

  return res.status(200).json({ ok: true });
}

// 문의 버튼(LINE·WeChat·메일·전화 등) 클릭 — 종류·페이지·첫 방문 채널만 저장. 링크 값(번호·ID·주소)은 받지도 저장하지도 않음.
// pageviews와 섞이면 방문수 통계가 부풀어서 따로 contact_clicks 표에 넣음(api/_inquiry_source.sql로 생성)
const CLICK_KINDS = ['line', 'wechat', 'email', 'phone', 'instagram', 'kakao', 'whatsapp'];
async function trackClick(body, res) {
  if (!CLICK_KINDS.includes(body.kind) || typeof body.path !== 'string' || body.path[0] !== '/') {
    return res.status(400).json({ error: '잘못된 요청' });
  }
  const src = cleanSource(body.src);
  const { error } = await supabase.from('contact_clicks').insert({
    kind: body.kind,
    path: body.path.split(/[?#]/)[0].slice(0, 200),
    channel: src.channel,
    utm_source: src.utm_source,
    landing_path: src.landing_path
  });
  if (error) console.error('contact_clicks insert error:', error.message);   // 표가 없으면(SQL 실행 전) 기록만 안 됨
  return res.status(200).json({ ok: true });
}
