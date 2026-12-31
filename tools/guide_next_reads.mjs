// 이미 발행된 가이드 페이지의 '이어서 읽을 글'(본문 끝)과 사이드바 '다른 가이드 글'을 guide.mjs 와 같은 규칙으로 다시 넣는다.
// 본문·제목·날짜는 건드리지 않고, 여러 번 돌려도 결과가 같다.  실행: node tools/guide_next_reads.mjs
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GUIDE, landingFor, nextReads, nextReadsHtml } from './guide.mjs';

const BASE = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const posts = JSON.parse(fs.readFileSync(path.join(BASE, 'guide/posts.json'), 'utf8'));
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const root = '../../';
let changed = 0;
for (const post of posts) {
  const file = path.join(BASE, 'guide', post.slug, 'index.html');
  const raw = fs.readFileSync(file, 'utf8');
  const nl = raw.includes('\r\n') ? '\r\n' : '\n';
  let h = raw.replace(/\r\n/g, '\n');
  const next = nextReads(post, posts);
  h = h.replace(/<div class="guide-sources guide-next">[\s\S]*?<\/div>\n\s*/, '');
  const at = [h.indexOf('<div class="guide-landing">'), h.indexOf('<div class="inline-cta">')].find(i => i > 0);
  if (!at) { console.log('자리 없음', post.slug); continue; }
  h = h.slice(0, at) + nextReadsHtml(next, root) + '\n        ' + h.slice(at);
  const lp = (landingFor(post) || {}).path;
  const same = o => lp && (landingFor(o) || {}).path === lp;
  const side = posts.filter(o => o.slug !== post.slug && !next.some(n => n.slug === o.slug))
    .sort((a, b) => (same(b) ? 1 : 0) - (same(a) ? 1 : 0)).slice(0, 5);
  h = h.replace(/(<p class="sidebar-title">다른 가이드 글<\/p>\n\s*)[\s\S]*?(\n\s*<\/div>)/,
    (_, a, b) => a + side.map(o => `<a href="${root}${GUIDE.path}/${esc(o.slug)}/" class="related-link">${esc(o.title)}</a>`).join('\n          ') + b);
  h = h.replace(/\n/g, nl);
  if (h !== raw) { fs.writeFileSync(file, h); changed++; }
}
console.log(`바뀐 가이드 ${changed} / ${posts.length}`);
