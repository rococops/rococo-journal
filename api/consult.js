// 온라인 상담 — 접수(기본), 사진 업로드(?action=upload), 본인 글 조회(?action=lookup)
// Vercel Hobby 서버리스 함수 12개 제한 때문에 파일을 늘리지 않고 action 쿼리로 분기
import { Resend } from 'resend';
import { createClient } from '@supabase/supabase-js';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { verifyTurnstile, makeTicket } from './_turnstile.js';

const resend = new Resend(process.env.RESEND_API_KEY);
const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY);

// 조용 시간(한국시간 23:00~08:00)에는 ntfy 지연 전달(Delay)로 다음 08:00에 도착하게 함
function ntfyDelay() {
  const kst = new Date(Date.now() + 9 * 3600 * 1000);   // UTC getter로 한국시간 읽기
  const h = kst.getUTCHours();
  if (h >= 8 && h < 23) return null;
  const next = Date.UTC(kst.getUTCFullYear(), kst.getUTCMonth(), kst.getUTCDate() + (h >= 23 ? 1 : 0), 8) - 9 * 3600 * 1000;
  return String(Math.floor(next / 1000));
}

const ALLOWED_CONTACT_METHODS = ['전화', '카카오톡', '이메일'];
const BUCKET = 'consult-photos';
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// 사진 업로드 — 클라이언트에서 리사이즈한 dataURL을 받아 비공개 버킷에 저장하고 경로만 반환.
// (버킷이 없으면 만들어 두어 최초 1회 수동 설정이 필요 없게 함)
async function handleUpload(req, res) {
  const { dataUrl } = req.body || {};
  if (!dataUrl || typeof dataUrl !== 'string' || !dataUrl.startsWith('data:image/')) {
    return res.status(400).json({ error: '이미지 형식이 올바르지 않습니다.' });
  }

  const match = dataUrl.match(/^data:(image\/(jpeg|png|webp));base64,(.+)$/);
  if (!match) return res.status(400).json({ error: '지원하지 않는 이미지 형식입니다.' });

  const contentType = match[1];
  const buffer = Buffer.from(match[3], 'base64');
  if (buffer.length > 4 * 1024 * 1024) {
    return res.status(413).json({ error: '이미지 용량이 너무 큽니다.' });
  }

  const ext = contentType === 'image/png' ? 'png' : contentType === 'image/webp' ? 'webp' : 'jpg';
  const path = `${new Date().toISOString().slice(0, 10)}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;

  let { error } = await supabase.storage.from(BUCKET).upload(path, buffer, { contentType });
  if (error && /bucket/i.test(error.message || '')) {
    await supabase.storage.createBucket(BUCKET, { public: false });
    ({ error } = await supabase.storage.from(BUCKET).upload(path, buffer, { contentType }));
  }
  if (error) return res.status(500).json({ error: error.message });

  return res.status(200).json({ ok: true, path });
}

// 로그인 회원이면 토큰에서 회원 id를 꺼냄(비로그인이면 null) — 본인 글은 비밀번호 없이 열람
function optionalMember(req) {
  const token = (req.headers.authorization || '').replace(/^Bearer\s+/i, '');
  if (!token) return null;
  try {
    return jwt.verify(token, process.env.JWT_SECRET);
  } catch (e) {
    return null;
  }
}

// 이름 마스킹 — 홍길동 → 홍*동, 홍길 → 홍*, 영문/닉네임은 가운데를 *로
function maskName(name) {
  const n = String(name || '').trim();
  if (n.length <= 1) return n || '-';
  if (n.length === 2) return n[0] + '*';
  return n[0] + '*'.repeat(n.length - 2) + n[n.length - 1];
}

// 내 상담 목록 — 전체 공개 목록은 두지 않음(상담 건수가 적어 오히려 역효과이고,
// 제목만으로도 어떤 시술을 문의했는지 드러나 민감함).
// 로그인 회원은 토큰으로, 비회원은 이름+비밀번호로 본인 글만 조회.
async function handleList(req, res) {
  const member = optionalMember(req);
  const { name, password } = req.body || {};

  if (member) {
    const { data, error } = await supabase
      .from('inquiries')
      .select('id, title, created_at, reply')
      .eq('member_id', member.sub)
      .order('created_at', { ascending: false })
      .limit(50);
    if (error) return res.status(500).json({ error: error.message });
    return res.status(200).json({
      ok: true, mode: 'member',
      inquiries: (data || []).map(r => ({
        id: r.id, title: r.title || '상담 문의', created_at: r.created_at, answered: !!r.reply, mine: true
      }))
    });
  }

  if (!name || !password) {
    return res.status(400).json({ error: '이름과 비밀번호를 입력해주세요.' });
  }

  const { data, error } = await supabase
    .from('inquiries')
    .select('id, title, created_at, reply, post_password_hash')
    .eq('name', String(name).trim())
    .order('created_at', { ascending: false })
    .limit(50);

  if (error) return res.status(500).json({ error: error.message });

  const mine = [];
  for (const row of data || []) {
    if (!row.post_password_hash) continue;
    if (await bcrypt.compare(String(password), row.post_password_hash)) {
      mine.push({ id: row.id, title: row.title || '상담 문의', created_at: row.created_at, answered: !!row.reply, mine: true });
    }
  }

  if (!mine.length) {
    return res.status(404).json({ error: '일치하는 상담 내역이 없습니다. 이름과 비밀번호를 확인해주세요.' });
  }
  return res.status(200).json({ ok: true, mode: 'guest', inquiries: mine });
}

// 글 열람 — 목록에서 글을 선택한 뒤 해당 글의 비밀번호를 입력받아 확인
async function handleView(req, res) {
  const { id, password } = req.body || {};
  if (!id) return res.status(400).json({ error: '잘못된 요청입니다.' });

  const { data: row, error } = await supabase
    .from('inquiries')
    .select('id, name, title, message, reply, replied_at, created_at, photos, post_password_hash, member_id')
    .eq('id', id)
    .maybeSingle();

  if (error) return res.status(500).json({ error: error.message });
  if (!row) return res.status(404).json({ error: '글을 찾을 수 없습니다.' });

  // 로그인한 본인 글이면 비밀번호 없이 열람
  const member = optionalMember(req);
  const isOwner = !!(member && row.member_id && row.member_id === member.sub);

  if (!isOwner) {
    if (!password) return res.status(400).json({ error: '비밀번호를 입력해주세요.' });
    if (!row.post_password_hash) {
      return res.status(403).json({ error: '비밀번호가 설정되지 않은 글입니다. 병원으로 문의해주세요.' });
    }
    const ok = await bcrypt.compare(String(password), row.post_password_hash);
    if (!ok) return res.status(401).json({ error: '비밀번호가 올바르지 않습니다.' });
  }

  delete row.post_password_hash;
  delete row.member_id;
  row.name = maskName(row.name);
  row.photo_count = Array.isArray(row.photos) ? row.photos.length : 0;
  delete row.photos;

  return res.status(200).json({ ok: true, inquiry: row });
}

// 상담 접수
// 스팸 차단 — 봇은 숨겨진 필드를 채우고, 폼을 사람보다 훨씬 빨리 제출함
function looksLikeSpam(body) {
  if (body.website) return '봇 감지';                       // 허니팟: 화면에 안 보이는 입력란
  const elapsed = Number(body.elapsed);
  if (Number.isFinite(elapsed) && elapsed < 3000) return '너무 빠른 제출';
  const text = `${body.title || ''} ${body.message || ''}`;
  if (/https?:\/\/|\bwww\./i.test(text)) return '링크 포함';  // 상담 글에 URL이 들어갈 일은 거의 없음
  return null;
}

// 같은 IP의 연속 등록 제한 (5분에 3건)
async function tooManyRecent(ip) {
  if (!ip) return false;
  const since = new Date(Date.now() - 5 * 60 * 1000).toISOString();
  const { count } = await supabase
    .from('inquiries')
    .select('id', { count: 'exact', head: true })
    .eq('client_ip', ip)
    .gte('created_at', since);
  return (count || 0) >= 3;
}

async function handleSubmit(req, res) {
  const { name, phone, email, contact_method, message, source, photos, password, title } = req.body || {};
  const member = optionalMember(req);

  const spam = looksLikeSpam(req.body || {});
  if (spam) {
    console.warn('스팸 차단:', spam);
    // 봇에게 차단 사유를 알려주면 우회하므로 정상 응답처럼 돌려보냄
    return res.status(200).json({ ok: true });
  }

  const ip = (req.headers['x-forwarded-for'] || '').split(',')[0].trim() || null;
  const captcha = await verifyTurnstile((req.body || {}).captcha, ip);
  if (!captcha.ok) {
    console.warn('캡차 실패:', captcha.reason);
    return res.status(400).json({ error: '자동 등록 방지 확인을 마친 뒤 다시 눌러주세요.' });
  }
  if (await tooManyRecent(ip)) {
    return res.status(429).json({ error: '잠시 후 다시 시도해주세요. 짧은 시간에 너무 많이 등록되었습니다.' });
  }

  if (!name || !message || !ALLOWED_CONTACT_METHODS.includes(contact_method)) {
    return res.status(400).json({ error: '필수 항목이 누락되었거나 값이 올바르지 않습니다.' });
  }
  // 해외 환자는 한국 휴대폰이 없을 수 있어 연락처·이메일 중 하나만 있으면 접수 가능
  if (!phone && !email) {
    return res.status(400).json({ error: '연락처 또는 이메일 중 하나는 입력해주세요.' });
  }
  if (email && !EMAIL_RE.test(email)) {
    return res.status(400).json({ error: '이메일 형식이 올바르지 않습니다.' });
  }
  if (contact_method === '이메일' && !email) {
    return res.status(400).json({ error: '이메일로 답변받으시려면 이메일을 입력해주세요.' });
  }
  if (contact_method !== '이메일' && !phone) {
    return res.status(400).json({ error: '전화·카카오톡으로 답변받으시려면 연락처를 입력해주세요.' });
  }
  // 로그인 회원은 본인 계정으로 글을 열람할 수 있어 비밀번호가 필수가 아님
  if (!member && (!password || String(password).length < 4)) {
    return res.status(400).json({ error: '답변 조회용 비밀번호를 4자 이상 입력해주세요.' });
  }

  const photoPaths = Array.isArray(photos) ? photos.filter(p => typeof p === 'string').slice(0, 5) : [];
  const post_password_hash = password ? await bcrypt.hash(String(password), 10) : null;

  const { error: dbError } = await supabase
    .from('inquiries')
    .insert({
      name, phone: phone || null, email: email || null, contact_method, message, source,
      title: (title && String(title).trim()) || '상담 문의',
      photos: photoPaths, post_password_hash,
      member_id: member ? member.sub : null,
      client_ip: ip
    });

  if (dbError) {
    console.error('Supabase insert error:', dbError);
    return res.status(500).json({ error: '접수 중 오류가 발생했습니다.' });
  }

  // 병원 알림 메일 — 실패해도 접수 자체는 성공 처리(환자 입장에서 접수는 끝난 것)
  try {
    await resend.emails.send({
      from: 'Rococo Journal <onboarding@resend.dev>',
      to: process.env.NOTIFY_EMAIL,
      subject: `[${source || '온라인 상담'}] ${name}님 문의${photoPaths.length ? ` (사진 ${photoPaths.length}장)` : ''}`,
      html: `
        <h2>새 상담 신청이 도착했습니다</h2>
        <p><strong>이름:</strong> ${name}</p>
        <p><strong>연락처:</strong> ${phone || '-'}</p>
        <p><strong>이메일:</strong> ${email || '-'}</p>
        <p><strong>희망 연락 방법:</strong> ${contact_method}</p>
        <p><strong>첨부 사진:</strong> ${photoPaths.length}장</p>
        <p><strong>문의 내용:</strong></p>
        <p>${String(message).replace(/\n/g, '<br>')}</p>
        <p>관리자 페이지에서 사진 확인 및 답변 등록이 가능합니다.</p>
      `
    });
  } catch (mailError) {
    console.error('Resend send error:', mailError);
  }

  // 휴대폰(ntfy) 알림 — 건수·종류만 보냄(ntfy.sh는 공개·비암호화라 이름·연락처·내용 금지). 실패해도 접수에 영향 없음
  try {
    if (process.env.NTFY_TOPIC) {
      await fetch(`https://ntfy.sh/${process.env.NTFY_TOPIC}`, {
        method: 'POST',
        headers: { Title: 'Rococo', Priority: 'high', ...(ntfyDelay() ? { Delay: ntfyDelay() } : {}) },
        body: '[저널] 새 상담 도착',
        signal: AbortSignal.timeout(5000)
      });
    }
  } catch (ntfyError) {
    console.error('ntfy send error:', ntfyError.message);
  }

  return res.status(200).json({ ok: true });
}

// 본원 rococops.com 퀵상담 칸용 — 캡차를 여기서 확인하고, PHP가 서명만 비교할 수 있는 확인표를 줌
// (본원 PHP 5는 바깥 HTTPS 요청이 실패할 수 있어서 이 서버가 대신 확인)
async function handleCaptchaTicket(req, res) {
  const { captcha, phone } = req.body || {};
  const digits = String(phone || '').replace(/\D/g, '');
  if (digits.length < 9) return res.status(400).json({ error: '연락처를 확인해주세요.' });
  if (!process.env.TURNSTILE_SECRET || !process.env.RBO_CAPTCHA_SECRET) {
    return res.status(503).json({ error: '캡차 설정 전입니다.' });
  }
  const ip = (req.headers['x-forwarded-for'] || '').split(',')[0].trim() || null;
  const v = await verifyTurnstile(captcha, ip);
  if (!v.ok || v.skipped) return res.status(400).json({ error: '자동 등록 방지 확인을 마친 뒤 다시 눌러주세요.' });
  return res.status(200).json({ ok: true, ticket: makeTicket(digits) });
}

export default async function handler(req, res) {
  // GitHub Pages(다른 도메인)에서 호출하므로 CORS 허용
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  const action = req.query?.action;
  if (action === 'upload') return handleUpload(req, res);
  if (action === 'list') return handleList(req, res);
  if (action === 'view') return handleView(req, res);
  if (action === 'captcha-ticket') return handleCaptchaTicket(req, res);
  return handleSubmit(req, res);
}
