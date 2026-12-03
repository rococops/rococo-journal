// 수술후기 진짜 잠금 도구 (2026-11-30)
//
//   node tools/lock_reviews.mjs --extract   지금 페이지에 들어 있는 후기 본문을 _review_bodies.json 으로 모음
//   node tools/lock_reviews.mjs --upload    _review_bodies.json 을 Supabase review_bodies 표에 올림
//   node tools/lock_reviews.mjs --rewrite   페이지에서 본문을 빼고 새 게이트(서버에서 본문 받기)로 교체
//   node tools/lock_reviews.mjs --lists-extract   후기 목록 페이지의 목록 본문을 _review_lists.json 으로 모음
//   node tools/lock_reviews.mjs --upload _review_lists.json   목록 본문 올림(파일 이름 생략 시 _review_bodies.json)
//   node tools/lock_reviews.mjs --lists-apply     목록 페이지에서 목록을 빼고 자리만 남김(서버에 올린 것만)
//   node tools/lock_reviews.mjs --lock-all        목록·전후사진·대표 사진 잠금을 한 번에(빌드 스크립트가 끝에 부름)
//   node tools/lock_reviews.mjs --hero            후기 상세의 대표 사진·og:image를 기본 썸네일로(환자 사진 공개 안 함)
//
// 순서는 꼭 extract → upload → rewrite. upload 전에 rewrite 하면 후기가 사라짐.
// _review_bodies.json 은 공개 저장소에 올라가면 안 됨(.gitignore 의 _*.json).
// 업로드 토큰은 저장소 루트 .review_token (gitignore) — DB 함수 import_review_bodies 가 해시로 확인.
import { readFileSync, writeFileSync, existsSync, readdirSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join, relative, sep } from 'node:path';
import { MEMBER_GATE, CASES_MSG, lockList, lockCases } from './review_utils.mjs';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const BODIES = join(ROOT, '_review_bodies.json');
const LISTS = join(ROOT, '_review_lists.json');
// 공개 목록용 모자이크 사진: 원본 주소 → images/mosaic/<해시>.png (tools/make_mosaic.py 가 만듦)
const MOSAIC_JOBS = new Map();
function mosaicFor(src, pagePath) {
  const clean = src.split('?')[0].split('#')[0];
  const SELF = /^https?:\/\/journal\.rococops\.com\//;
  let from;
  if (SELF.test(clean)) from = join(ROOT, clean.replace(SELF, ''));
  else if (/^https?:/.test(clean)) from = clean;
  else if (clean.startsWith('/')) from = join(ROOT, clean.slice(1));
  else from = join(dirname(pagePath), clean);
  const id = /^https?:/.test(from) ? from : relative(ROOT, from).split(sep).join('/');
  const key = createHash('sha1').update(id).digest('hex').slice(0, 16);
  const out = `images/mosaic/${key}.png`;
  MOSAIC_JOBS.set(key, { out, src: from });
  return '/' + out;
}   // 후기 목록 본문(음수 번호), gitignore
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
  const file = process.argv[3] ? join(ROOT, process.argv[3]) : BODIES;
  const rows = JSON.parse(readFileSync(file, 'utf8'));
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
    const isCases = relative(ROOT, p).split(sep).join('/') === 'cases/index.html';
    s = s.replace(OLD_GATE_RE, () => MEMBER_GATE(root, isCases ? CASES_MSG : undefined));
    writeLike(p, s);
    gates++;
  }
  console.log(`게이트 교체 ${gates}쪽, 본문 잠금 ${locked}쪽` + (skipped.length ? `, 본문 없어서 건너뜀: ${skipped.join(',')}` : ''));
} else if (mode === '--lists-extract' || mode === '--lists-apply') {
  const listPages = walk(ROOT).filter(p => /(^|\/)reviews\/index\.html$|^cases\/index\.html$/.test(relative(ROOT, p).split(sep).join('/')));
  const have = mode === '--lists-apply' ? new Set(JSON.parse(readFileSync(LISTS, 'utf8')).map(r => r.num)) : null;
  const out = [];
  let applied = 0;
  const skipped = [];
  const pending = [];
  for (const p of listPages) {
    const rel = relative(ROOT, p).split(sep).join('/');
    const mosaic = have ? (src => mosaicFor(src, p)) : null;
    const { html, body } = rel === 'cases/index.html' ? lockCases(readLF(p), rel, mosaic) : lockList(readLF(p), rel, mosaic);
    if (!body) continue; // 이미 잠근 목록
    out.push(body);
    if (have) {
      if (!have.has(body.num)) { skipped.push(rel); continue; } // 서버에 없으면 건드리지 않음
      pending.push([p, html]);
      applied++;
    }
  }
  if (have && pending.length) {
    // 공개 목록의 모자이크 사진 만들기 → 못 만든 것은 기본 썸네일로
    const jobsFile = join(ROOT, '_mosaic_jobs.json');
    writeFileSync(jobsFile, JSON.stringify([...MOSAIC_JOBS.values()]), 'utf8');
    try { execFileSync('python', [join(ROOT, 'tools', 'make_mosaic.py'), jobsFile], { stdio: 'inherit' }); } catch (e) { console.error('모자이크 생성 오류', e.message); }
    for (let [pp, h] of pending) {
      for (const j of MOSAIC_JOBS.values()) if (!existsSync(join(ROOT, j.out))) h = h.split('/' + j.out).join('/images/thumbnails/1-1.jpg');
      writeLike(pp, h);
    }
  }
  if (!have) { writeFileSync(LISTS, JSON.stringify(out), 'utf8'); console.log(`목록 ${out.length}쪽 추출 → _review_lists.json`); }
  else console.log(`목록 잠금 ${applied}쪽` + (skipped.length ? `, 서버에 없어서 건너뜀: ${skipped.join(', ')}` : ''));
} else if (mode === '--lock-all') {
  // 빌드 스크립트(build_reviews·build_reviews_hub·build_pages)가 끝에 부름 — 다시 만든 목록·전후사진·대표 사진을 다시 잠금
  if (!existsSync(join(ROOT, '.review_token'))) {
    console.error('\n[경고] .review_token 이 없어 후기 목록·전후사진 잠금을 못 했습니다. 이대로 push 하면 목록이 공개됩니다.\n');
    process.exit(1);
  }
  const me = fileURLToPath(import.meta.url);
  const run = (...a) => execFileSync(process.execPath, [me, ...a], { stdio: 'inherit' });
  run('--lists-extract');
  run('--upload', '_review_lists.json');
  run('--lists-apply');
  run('--hero');
  run('--rewrite');
} else if (mode === '--hero') {
  // 후기 상세 대표 사진·공유 이미지가 환자 사진(본원 원본)이면 기본 썸네일로 바꿈
  const THUMB = '../../../../images/thumbnails/1-1.jpg';
  let n = 0;
  for (const p of walk(ROOT)) {
    if (!detailNum(p)) continue;
    const s0 = readLF(p);
    const s1 = s0
      .replace(/(<meta property="og:image" content=")https:\/\/rococops\.com\/files\/postscript\/[^"]*(")/, `$1${THUMB}$2`)
      .replace(/(<div class="article-hero-img"><img src=")https:\/\/rococops\.com\/files\/postscript\/[^"]*(")/, `$1${THUMB}$2`);
    if (s1 !== s0) { writeLike(p, s1); n++; }
  }
  console.log(`대표 사진 교체 ${n}쪽`);
} else {
  console.log('사용법: node tools/lock_reviews.mjs --extract | --upload [파일] | --rewrite | --lists-extract | --lists-apply | --hero');
}
