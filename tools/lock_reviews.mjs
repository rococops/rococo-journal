// 수술후기 진짜 잠금 도구 (2026-11-30)
//
//   node tools/lock_reviews.mjs --extract   지금 페이지에 들어 있는 후기 본문을 _review_bodies.json 으로 모음
//   node tools/lock_reviews.mjs --upload    _review_bodies.json 을 Supabase review_bodies 표에 올림
//   node tools/lock_reviews.mjs --rewrite   페이지에서 본문을 빼고 새 게이트(서버에서 본문 받기)로 교체
//
// 순서는 꼭 extract → upload → rewrite. upload 전에 rewrite 하면 후기가 사라짐.
// _review_bodies.json 은 공개 저장소에 올라가면 안 됨(.gitignore 의 _*.json).
// 업로드 토큰은 저장소 루트 .review_token (gitignore) — DB 함수 import_review_bodies 가 해시로 확인.
import { readFileSync, writeFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, relative, sep } from 'node:path';
import { MEMBER_GATE } from './review_utils.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const BODIES = join(ROOT, '_review_bodies.json');
const SUPABASE_URL = 'https://dppqorqiahdhdlufmqqj.supabase.co';
// 공개용(anon) 키 — 브라우저에 노출돼도 되는 키. RLS와 업로드 토큰으로 보호됨.
const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY || (existsSync(join(ROOT, '.supabase_anon'))
  ? readFileSync(join(ROOT, '.supabase_anon'), 'utf8').trim() : '');

const BODY_RE = /<div class="paywalled" data-nosnippet>\n([\s\S]*?)\n        <\/div>\n        <div class="inline-cta">/;
const OLD_GATE_RE = /<script>\n\(function\(\)\{\n  var (?:ok = false|t = null);[\s\S]*?\n\}\)\(\);\n<\/script>/;

// 일부 페이지는 CRLF 줄바꿈 — LF로 읽고, 쓸 때 원래 줄바꿈으로 되돌림
const readLF = p => readFileSync(p, 'utf8').replace(/\r\n/g, '\n');
const writeLike = (p, s) => writeFileSync(p, readFileSync(p, 'utf8').includes('\r\n') ? s.replace(/\n/g, '\r\n') : s, 'utf8');

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    if (name.startsWith('.') || name === 'node_modules') continue;
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, out);
    else if (name === 'index.html') out.push(p);
  }
  return out;
}
const pages = walk(ROOT).filter(p => { const s = readLF(p); return s.includes('rococo_member_token') && OLD_GATE_RE.test(s); });
const detailNum = p => { const m = relative(ROOT, p).split(sep).join('/').match(/\/reviews\/(\d+)\/index\.html$/); return m ? Number(m[1]) : null; };

const mode = process.argv[2];

if (mode === '--extract') {
  const map = new Map(existsSync(BODIES) ? JSON.parse(readFileSync(BODIES, 'utf8')).map(r => [r.num, r]) : []);
  let n = 0;
  for (const p of pages) {
    const num = detailNum(p);
    if (!num) continue;
    const m = readLF(p).match(BODY_RE);
    if (!m) continue; // 이미 잠근 페이지
    map.set(num, { num, html: m[1].trim() });
    n++;
  }
  writeFileSync(BODIES, JSON.stringify([...map.values()]), 'utf8');
  console.log(`본문 ${n}건 추출 → _review_bodies.json (전체 ${map.size}건)`);
} else if (mode === '--upload') {
  const token = readFileSync(join(ROOT, '.review_token'), 'utf8').trim();
  if (!SUPABASE_ANON_KEY) { console.error('SUPABASE_ANON_KEY 또는 .supabase_anon 파일이 필요합니다.'); process.exit(1); }
  const rows = JSON.parse(readFileSync(BODIES, 'utf8'));
  let done = 0;
  for (let i = 0; i < rows.length; i += 100) {
    const chunk = rows.slice(i, i + 100);
    const res = await fetch(`${SUPABASE_URL}/rest/v1/rpc/import_review_bodies`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${SUPABASE_ANON_KEY}` },
      body: JSON.stringify({ p_token: token, p_rows: chunk })
    });
    if (!res.ok) { console.error('업로드 실패', res.status, await res.text()); process.exit(1); }
    done += chunk.length;
  }
  console.log(`업로드 완료 ${done}건`);
} else if (mode === '--rewrite') {
  const have = new Set(JSON.parse(readFileSync(BODIES, 'utf8')).map(r => r.num));
  let gates = 0, locked = 0, skipped = [];
  for (const p of pages) {
    let s = readLF(p);
    const num = detailNum(p);
    if (num && BODY_RE.test(s)) {
      if (!have.has(num)) { skipped.push(num); continue; } // 서버에 본문이 없으면 건드리지 않음
      s = s.replace(BODY_RE, `<div class="paywalled" data-nosnippet data-review="${num}"></div>\n        <div class="inline-cta">`);
      locked++;
    }
    const old = s.match(OLD_GATE_RE)[0];
    const root = (old.match(/href="([^"]*?)member\/login\//) || [, ''])[1];
    s = s.replace(OLD_GATE_RE, () => MEMBER_GATE(root));
    writeLike(p, s);
    gates++;
  }
  console.log(`게이트 교체 ${gates}쪽, 본문 잠금 ${locked}쪽` + (skipped.length ? `, 본문 없어서 건너뜀: ${skipped.join(',')}` : ''));
} else {
  console.log('사용법: node tools/lock_reviews.mjs --extract | --upload | --rewrite');
}
