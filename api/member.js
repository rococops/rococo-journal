// 회원 기능을 한 파일로 묶음 — Vercel Hobby 플랜 서버리스 함수 12개 제한 때문에 파일을 늘리지 않고
// ?action= 쿼리로 분기.
//
// 2026-11-30 카카오·네이버 로그인으로 전환: 아이디·비밀번호 가입/로그인은 없앰.
//   GET  /auth/{kakao|naver}/start?return=...   (vercel.json rewrite → ?action=oauth-start)
//   GET  /auth/{kakao|naver}/callback           (vercel.json rewrite → ?action=oauth-callback)
//   POST ?action=review-body   후기 본문 — 서버가 JWT 서명과 회원 존재를 확인한 뒤에만 내려줌
//   POST ?action=me | delete-account | admin-list | admin-delete
//
// 로그인 앱은 대표님 계정의 카카오·네이버 앱 하나를 저널·본원·(나중의) rococops.com 메인이 함께 씀.
// 그래서 Redirect URI는 항상 이 API 서버 주소이고, 로그인이 끝나면 허용된 사이트로만 토큰을 돌려보냄.
import { createClient } from '@supabase/supabase-js';
import jwt from 'jsonwebtoken';
import crypto from 'node:crypto';

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY);

// 로그인 뒤 돌아갈 수 있는 사이트 — 여기 없는 주소로는 토큰을 절대 보내지 않음(토큰 탈취 방지)
const RETURN_ORIGINS = {
  'https://journal.rococops.com': '/member/callback/',
  'https://rococo-journal-api.vercel.app': '/member/callback/',
  'https://rococops.com': '/member/callback/',      // 저널이 메인 도메인으로 올라갈 때 대비
  'https://www.rococops.com': '/member/callback/'
};
const DEFAULT_ORIGIN = 'https://journal.rococops.com';

// Redirect URI의 앞부분 — 카카오·네이버 개발자 화면에 등록한 주소와 글자 하나까지 같아야 함.
// 나중에 API를 rococops.com으로 옮기면 Vercel 환경변수 OAUTH_REDIRECT_BASE만 바꾸면 됨.
function redirectBase() {
  return (process.env.OAUTH_REDIRECT_BASE || 'https://rococo-journal-api.vercel.app').replace(/\/$/, '');
}
function redirectUri(provider) {
  return `${redirectBase()}/auth/${provider}/callback`;
}

const PROVIDERS = {
  kakao: {
    clientId: () => process.env.KAKAO_REST_API_KEY,
    clientSecret: () => process.env.KAKAO_CLIENT_SECRET || '', // 카카오는 Client Secret을 켰을 때만 필요
    authorizeUrl(state) {
      const q = new URLSearchParams({
        client_id: this.clientId(), redirect_uri: redirectUri('kakao'),
        response_type: 'code', state, scope: 'profile_nickname'
      });
      return `https://kauth.kakao.com/oauth/authorize?${q}`;
    },
    async fetchProfile(code) {
      const body = new URLSearchParams({
        grant_type: 'authorization_code', client_id: this.clientId(),
        redirect_uri: redirectUri('kakao'), code
      });
      if (this.clientSecret()) body.set('client_secret', this.clientSecret());
      const tokRes = await fetch('https://kauth.kakao.com/oauth/token', {
        method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded;charset=utf-8' }, body
      });
      const tok = await tokRes.json();
      if (!tok.access_token) throw new Error('kakao token: ' + (tok.error_description || tok.error || tokRes.status));
      const meRes = await fetch('https://kapi.kakao.com/v2/user/me', {
        headers: { Authorization: `Bearer ${tok.access_token}` }
      });
      const me = await meRes.json();
      if (!me.id) throw new Error('kakao profile: ' + meRes.status);
      const nickname = me.kakao_account?.profile?.nickname || me.properties?.nickname || '';
      return { id: String(me.id), nickname };
    }
  },
  naver: {
    clientId: () => process.env.NAVER_CLIENT_ID,
    clientSecret: () => process.env.NAVER_CLIENT_SECRET,
    authorizeUrl(state) {
      const q = new URLSearchParams({
        response_type: 'code', client_id: this.clientId(),
        redirect_uri: redirectUri('naver'), state
      });
      return `https://nid.naver.com/oauth2.0/authorize?${q}`;
    },
    async fetchProfile(code, state) {
      const q = new URLSearchParams({
        grant_type: 'authorization_code', client_id: this.clientId(),
        client_secret: this.clientSecret(), code, state
      });
      const tokRes = await fetch(`https://nid.naver.com/oauth2.0/token?${q}`);
      const tok = await tokRes.json();
      if (!tok.access_token) throw new Error('naver token: ' + (tok.error_description || tok.error || tokRes.status));
      const meRes = await fetch('https://openapi.naver.com/v1/nid/me', {
        headers: { Authorization: `Bearer ${tok.access_token}` }
      });
      const me = await meRes.json();
      if (!me.response?.id) throw new Error('naver profile: ' + (me.message || meRes.status));
      return { id: String(me.response.id), nickname: me.response.nickname || '' };
    }
  }
};

// ── state(위조 요청 방지) — 서명한 값을 쿠키와 주소에 함께 실어 콜백에서 둘이 같은지 확인 ──
function sign(data) {
  return crypto.createHmac('sha256', process.env.JWT_SECRET).update(data).digest('base64url');
}
function makeState(obj) {
  const data = Buffer.from(JSON.stringify(obj)).toString('base64url');
  return `${data}.${sign(data)}`;
}
function readState(state) {
  const [data, sig] = String(state || '').split('.');
  if (!data || !sig) return null;
  const expect = sign(data);
  if (sig.length !== expect.length || !crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expect))) return null;
  try {
    const obj = JSON.parse(Buffer.from(data, 'base64url').toString());
    return obj.exp > Date.now() ? obj : null;
  } catch (e) { return null; }
}
function readCookie(req, name) {
  const m = (req.headers.cookie || '').match(new RegExp('(?:^|;\\s*)' + name + '=([^;]+)'));
  return m ? decodeURIComponent(m[1]) : null;
}

// return 값 정리 — 허용된 사이트의 주소만 통과, 나머지는 저널 수술후기로
function normalizeReturn(raw) {
  const fallback = { origin: DEFAULT_ORIGIN, path: '/reviews/' };
  if (!raw) return fallback;
  try {
    const u = new URL(raw, DEFAULT_ORIGIN);
    if (!RETURN_ORIGINS[u.origin]) return fallback;
    if (u.pathname.startsWith('/member/')) return { origin: u.origin, path: '/reviews/' };
    return { origin: u.origin, path: u.pathname + u.search };
  } catch (e) { return fallback; }
}

function loginFailRedirect(res, origin, reason) {
  const o = RETURN_ORIGINS[origin] ? origin : DEFAULT_ORIGIN;
  res.writeHead(302, { Location: `${o}/member/login/?error=${encodeURIComponent(reason)}` });
  return res.end();
}

function handleOauthStart(req, res) {
  const provider = req.query.provider;
  const p = PROVIDERS[provider];
  const ret = normalizeReturn(req.query.return);
  if (!p) return loginFailRedirect(res, ret.origin, 'provider');
  if (!p.clientId()) return loginFailRedirect(res, ret.origin, 'not-ready');

  const nonce = crypto.randomBytes(16).toString('base64url');
  const state = makeState({ n: nonce, p: provider, o: ret.origin, r: ret.path, exp: Date.now() + 10 * 60 * 1000 });
  // 로그인 화면에서 돌아오는 건 최상위 GET 이동이라 SameSite=Lax 쿠키가 함께 옴
  res.setHeader('Set-Cookie', `rococo_oauth=${nonce}; Path=/auth; Max-Age=600; HttpOnly; Secure; SameSite=Lax`);
  res.writeHead(302, { Location: p.authorizeUrl(state) });
  return res.end();
}

async function handleOauthCallback(req, res) {
  const provider = req.query.provider;
  const p = PROVIDERS[provider];
  const st = readState(req.query.state);
  const origin = st?.o || DEFAULT_ORIGIN;
  res.setHeader('Set-Cookie', 'rococo_oauth=; Path=/auth; Max-Age=0; HttpOnly; Secure; SameSite=Lax');

  if (req.query.error) return loginFailRedirect(res, origin, 'cancel'); // 사용자가 동의 화면에서 취소
  if (!p || !st || st.p !== provider || st.n !== readCookie(req, 'rococo_oauth') || !req.query.code) {
    return loginFailRedirect(res, origin, 'state');
  }

  let profile;
  try {
    profile = await p.fetchProfile(req.query.code, req.query.state);
  } catch (e) {
    console.error('[oauth]', e.message);
    return loginFailRedirect(res, origin, 'provider-error');
  }

  const nickname = (profile.nickname || '').trim().slice(0, 40) || '회원';
  const { data: found, error: findErr } = await supabase
    .from('members').select('id')
    .eq('provider', provider).eq('provider_id', profile.id)
    .maybeSingle();
  if (findErr) { console.error('[oauth] find', findErr.message); return loginFailRedirect(res, origin, 'db'); }

  let memberId = found?.id;
  if (memberId) {
    await supabase.from('members').update({ name: nickname }).eq('id', memberId);
  } else {
    // 처음 로그인 = 가입. 로그인 화면에 약관·개인정보 수집(회원번호·닉네임) 안내를 띄우고 진행함
    const { data: created, error: insErr } = await supabase.from('members').insert({
      provider, provider_id: profile.id, name: nickname,
      terms_agreed: true, privacy_agreed: true
    }).select('id').single();
    if (insErr) { console.error('[oauth] insert', insErr.message); return loginFailRedirect(res, origin, 'db'); }
    memberId = created.id;
  }

  // 예전과 같은 모양의 JWT(30일) — 후기·상담 페이지가 그대로 동작
  const token = jwt.sign(
    { sub: memberId, name: nickname, provider },
    process.env.JWT_SECRET,
    { expiresIn: '30d' }
  );
  // 토큰은 # 뒤(fragment)에 실어 보냄 — 서버 접속 기록·Referer에 남지 않음
  const frag = new URLSearchParams({ token, name: nickname, return: st.r });
  res.writeHead(302, { Location: `${origin}${RETURN_ORIGINS[origin]}#${frag}` });
  return res.end();
}

// 카카오 연결 해제 웹훅 — 회원이 카카오 쪽에서 우리 앱 연결을 끊으면 카카오가 알려 줌 → 회원 기록 삭제.
// 카카오가 보내는 Authorization: "KakaoAK {어드민 키}" 로 진짜 카카오 요청인지 확인(환경변수 KAKAO_ADMIN_KEY).
async function handleKakaoUnlink(req, res) {
  const admin = process.env.KAKAO_ADMIN_KEY;
  if (!admin || (req.headers.authorization || '') !== `KakaoAK ${admin}`) {
    return res.status(401).json({ error: 'unauthorized' });
  }
  const src = { ...(req.query || {}), ...(typeof req.body === 'object' && req.body ? req.body : {}) };
  const userId = String(src.user_id || '').trim();
  if (!userId) return res.status(400).json({ error: 'user_id 필요' });
  const { error } = await supabase.from('members').delete().eq('provider', 'kakao').eq('provider_id', userId);
  if (error) return res.status(500).json({ error: error.message });
  return res.status(200).json({ ok: true });
}

// 서명이 맞고, 회원이 아직 있는 토큰만 통과(탈퇴·삭제된 회원의 토큰은 거절)
async function requireMember(req, res) {
  const token = (req.headers.authorization || '').replace(/^Bearer\s+/i, '');
  if (!token) { res.status(401).json({ error: '로그인이 필요합니다.' }); return null; }
  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET);
  } catch (e) {
    res.status(401).json({ error: '로그인이 만료되었습니다. 다시 로그인해주세요.' });
    return null;
  }
  const { data, error } = await supabase.from('members').select('id').eq('id', payload.sub).maybeSingle();
  if (error) { res.status(500).json({ error: error.message }); return null; }
  if (!data) { res.status(401).json({ error: '다시 로그인해주세요.' }); return null; }
  return payload;
}

async function handleReviewBody(req, res) {
  const num = parseInt((req.body || {}).num, 10);
  if (!num) return res.status(400).json({ error: '잘못된 요청입니다.' });
  const payload = await requireMember(req, res);
  if (!payload) return;
  const { data, error } = await supabase.from('review_bodies').select('html').eq('num', num).maybeSingle();
  if (error) return res.status(500).json({ error: error.message });
  if (!data) return res.status(404).json({ error: '후기를 찾을 수 없습니다.' });
  res.setHeader('Cache-Control', 'private, no-store');
  return res.status(200).json({ ok: true, html: data.html });
}

async function handleMe(req, res) {
  const payload = await requireMember(req, res);
  if (!payload) return;
  const { data: member, error } = await supabase
    .from('members')
    .select('name, provider, created_at')
    .eq('id', payload.sub)
    .maybeSingle();
  if (error) return res.status(500).json({ error: error.message });
  if (!member) return res.status(404).json({ error: '회원 정보를 찾을 수 없습니다.' });
  return res.status(200).json({ ok: true, member });
}

async function handleDeleteAccount(req, res) {
  const payload = await requireMember(req, res);
  if (!payload) return;
  const { error } = await supabase.from('members').delete().eq('id', payload.sub);
  if (error) return res.status(500).json({ error: error.message });
  return res.status(200).json({ ok: true });
}

// 관리자(병원)용 — 다른 admin API들과 동일하게 ADMIN_PASSWORD로 인증.
function requireAdmin(req, res) {
  const pw = (req.headers.authorization || '').replace(/^Bearer\s+/i, '');
  if (!pw || pw !== process.env.ADMIN_PASSWORD) {
    res.status(401).json({ error: '인증 실패' });
    return false;
  }
  return true;
}

async function handleAdminList(req, res) {
  if (!requireAdmin(req, res)) return;
  const { data, error } = await supabase
    .from('members')
    .select('id, name, provider, created_at')
    .order('created_at', { ascending: false })
    .limit(500);
  if (error) return res.status(500).json({ error: error.message });
  return res.status(200).json({ ok: true, members: data });
}

async function handleAdminDelete(req, res) {
  if (!requireAdmin(req, res)) return;
  const { id } = req.body || {};
  if (!id) return res.status(400).json({ error: 'id 필요' });
  const { error } = await supabase.from('members').delete().eq('id', id);
  if (error) return res.status(500).json({ error: error.message });
  return res.status(200).json({ ok: true });
}

export default async function handler(req, res) {
  const action = req.query?.action;

  if (action === 'kakao-unlink') return handleKakaoUnlink(req, res); // 카카오 서버가 GET/POST로 호출

  // 로그인 시작·콜백은 브라우저가 직접 이동해 오는 GET 요청
  if (req.method === 'GET') {
    if (action === 'oauth-start') return handleOauthStart(req, res);
    if (action === 'oauth-callback') return handleOauthCallback(req, res);
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const origin = req.headers.origin || '';
  const allowed = Object.keys(RETURN_ORIGINS);
  res.setHeader('Access-Control-Allow-Origin', allowed.includes(origin) ? origin : allowed[0]);
  res.setHeader('Vary', 'Origin');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  if (action === 'review-body') return handleReviewBody(req, res);
  if (action === 'me') return handleMe(req, res);
  if (action === 'delete-account') return handleDeleteAccount(req, res);
  if (action === 'admin-list') return handleAdminList(req, res);
  if (action === 'admin-delete') return handleAdminDelete(req, res);
  return res.status(400).json({ error: '잘못된 요청입니다.' });
}
