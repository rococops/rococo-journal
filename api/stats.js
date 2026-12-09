import { createClient } from '@supabase/supabase-js';
import { CHANNELS } from './_source.js';   // 유입 채널 이름

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY);

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });

  const password = (req.headers.authorization||'').replace('Bearer ','') || req.query.password;
  if (password !== process.env.ADMIN_PASSWORD) {
    return res.status(401).json({ error: '비밀번호가 올바르지 않습니다.' });
  }

  // 채널별 월 접수 수(?view=channels) — 상담·예약 따로, 최근 6개월(6개월 지난 접수는 자동 삭제되는 규칙과 맞춤)
  if (req.query.view === 'channels') return channelTable(res);

  // Vercel 서버는 UTC로 동작해서 그냥 setHours(0,0,0,0)을 쓰면
  // "오늘"이 한국시간 오전 9시에 리셋됨 → 한국시간(UTC+9) 기준으로 직접 계산
  const KST_OFFSET = 9 * 60 * 60 * 1000;
  function kstDateStr(dateLike) {
    return new Date(new Date(dateLike).getTime() + KST_OFFSET).toISOString().slice(0, 10);
  }
  function kstMidnightUtc(dateLike) {
    const k = new Date(new Date(dateLike).getTime() + KST_OFFSET);
    return new Date(Date.UTC(k.getUTCFullYear(), k.getUTCMonth(), k.getUTCDate()) - KST_OFFSET);
  }

  const todayStart = kstMidnightUtc(Date.now());
  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
  const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

  // Supabase는 한 번에 최대 1000행만 돌려준다. 그대로 쓰면 방문이 1000건을 넘는 순간
  // 뒤쪽 날짜가 통째로 잘려서 그래프가 0으로 붙는다 → 1000행씩 나눠 끝까지 가져온다
  async function fetchAll(buildQuery) {
    const PAGE = 1000;
    const all = [];
    for (let from = 0; from < 200000; from += PAGE) {
      const { data, error } = await buildQuery().order('created_at', { ascending: true }).range(from, from + PAGE - 1);
      if (error) return { data: null, error };
      all.push(...data);
      if (data.length < PAGE) break;
    }
    return { data: all, error: null };
  }

  const [todayRes, weekRes, totalRes, monthRes, consultRes] = await Promise.all([
    supabase.from('pageviews').select('*', { count: 'exact', head: true }).gte('created_at', todayStart.toISOString()),
    fetchAll(() => supabase.from('pageviews').select('path, referrer, created_at').gte('created_at', sevenDaysAgo.toISOString())),
    supabase.from('pageviews').select('*', { count: 'exact', head: true }),
    fetchAll(() => supabase.from('pageviews').select('created_at').gte('created_at', thirtyDaysAgo.toISOString())),
    supabase.from('inquiries').select('*', { count: 'exact', head: true }).gte('created_at', thirtyDaysAgo.toISOString()),
  ]);

  if (weekRes.error) {
    return res.status(500).json({ error: '통계 조회 실패' });
  }

  const rows = weekRes.data || [];

  // 인기 페이지 TOP 10 (최근 7일)
  const pathCounts = {};
  const referrerCounts = {};
  for (const row of rows) {
    pathCounts[row.path] = (pathCounts[row.path] || 0) + 1;
    const ref = row.referrer || '(직접 입력)';
    referrerCounts[ref] = (referrerCounts[ref] || 0) + 1;
  }
  const topPages = Object.entries(pathCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10)
    .map(([path, count]) => ({ path, count }));
  const topReferrers = Object.entries(referrerCounts)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10)
    .map(([referrer, count]) => ({ referrer, count }));

  // 최근 30일 일별 방문수
  const dailyCounts = {};
  for (let i = 29; i >= 0; i--) {
    dailyCounts[kstDateStr(Date.now() - i * 24 * 60 * 60 * 1000)] = 0;
  }
  for (const row of (monthRes.data || [])) {
    const day = kstDateStr(row.created_at);
    if (day in dailyCounts) dailyCounts[day]++;
  }
  const dailyViews = Object.entries(dailyCounts).map(([date, count]) => ({ date, count }));

  return res.status(200).json({
    ok: true,
    today: todayRes.count || 0,
    last7days: rows.length,
    total: totalRes.count || 0,
    consultCount30: consultRes.count || 0,
    dailyViews,
    topPages,
    topReferrers,
  });
}

// 채널별 월 접수 표 — 행=채널, 열=월(한국시간 접수일 기준), 칸마다 상담·예약 수
async function channelTable(res) {
  const KST = 9 * 3600 * 1000;
  const now = new Date(Date.now() + KST);
  const months = [];
  for (let i = 5; i >= 0; i--) {
    const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1));
    months.push(d.toISOString().slice(0, 7));
  }
  const since = new Date(Date.parse(months[0] + '-01T00:00:00Z') - KST).toISOString();

  const counts = {};   // counts[channel][month] = { consult, reserve }
  let missing = false; // DB에 channel 칸이 아직 없음(SQL 실행 전)
  for (const [table, key] of [['inquiries', 'consult'], ['reservations', 'reserve']]) {
    const all = [];
    for (let from = 0; from < 50000; from += 1000) {
      const { data, error } = await supabase.from(table).select('channel, created_at')
        .gte('created_at', since).order('created_at', { ascending: true }).range(from, from + 999);
      if (error) {
        if (/42703|channel/i.test(`${error.code} ${error.message}`)) { missing = true; break; }
        return res.status(500).json({ error: '채널 통계 조회 실패' });
      }
      all.push(...data);
      if (data.length < 1000) break;
    }
    for (const r of all) {
      const m = new Date(Date.parse(r.created_at) + KST).toISOString().slice(0, 7);
      const ch = r.channel || 'none';   // 유입 기록을 시작하기 전 접수
      counts[ch] = counts[ch] || {};
      counts[ch][m] = counts[ch][m] || { consult: 0, reserve: 0 };
      counts[ch][m][key]++;
    }
  }
  const labels = { ...CHANNELS, none: '기록 전 접수' };
  const rows = Object.keys(labels)
    .filter(ch => counts[ch])
    .map(ch => ({ channel: ch, label: labels[ch], months: counts[ch] }));

  // 문의 버튼 클릭(contact_clicks) — 행=채널, 칸=월별 클릭 수, kinds=6개월 종류별 합
  const clickCounts = {};
  let clicksMissing = false;   // 표가 아직 없음(SQL 실행 전)
  for (let from = 0; from < 50000; from += 1000) {
    const { data, error } = await supabase.from('contact_clicks').select('channel, kind, created_at')
      .gte('created_at', since).order('created_at', { ascending: true }).range(from, from + 999);
    if (error) { clicksMissing = true; break; }
    for (const r of data) {
      const m = new Date(Date.parse(r.created_at) + KST).toISOString().slice(0, 7);
      const ch = CHANNELS[r.channel] ? r.channel : 'other';
      const c = clickCounts[ch] = clickCounts[ch] || { months: {}, kinds: {} };
      c.months[m] = (c.months[m] || 0) + 1;
      c.kinds[r.kind] = (c.kinds[r.kind] || 0) + 1;
    }
    if (data.length < 1000) break;
  }
  const clickRows = Object.keys(CHANNELS)
    .filter(ch => clickCounts[ch])
    .map(ch => ({ channel: ch, label: CHANNELS[ch], ...clickCounts[ch] }));
  return res.status(200).json({ ok: true, missing, months, rows, clicksMissing, clickRows });
}
