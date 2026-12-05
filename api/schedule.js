import { createClient } from '@supabase/supabase-js';
import { upcomingOffDays, closedDates } from './_reserve_rules.js';

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY);

export default async function handler(req, res) {
  const origin = req.headers.origin || '';
  const allowed = ['https://journal.rococops.com','https://rococo-journal-api.vercel.app'];
  res.setHeader('Access-Control-Allow-Origin', allowed.includes(origin) ? origin : allowed[0]);
  res.setHeader('Access-Control-Allow-Methods', 'GET, PATCH, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  if (req.method === 'OPTIONS') return res.status(200).end();

  if (req.method === 'GET') {
    const { data, error } = await supabase.from('settings').select('value').eq('key','schedule').single();
    if (error) return res.status(500).json({ error: error.message });
    // off_days: 관리 화면용 앞으로 1년 일요일·공휴일 목록, closed_dates: 예약 화면 달력용 문 닫는 날짜
    return res.status(200).json({ ok:true, schedule: data.value, off_days: upcomingOffDays(data.value || {}), closed_dates: closedDates(data.value || {}) });
  }

  if (req.method === 'PATCH') {
    const password = (req.headers.authorization||'').replace('Bearer ','') || req.body?.password;
    if (password !== process.env.ADMIN_PASSWORD) return res.status(401).json({ error: '인증 실패' });
    const { schedule } = req.body || {};
    if (!schedule) return res.status(400).json({ error: 'schedule 필요' });
    // 당일 예약 설정 값 정리(기본 끔, 0~12시간)
    const sd = schedule.same_day || {};
    schedule.same_day = { enabled: !!sd.enabled, lead_hours: Math.min(12, Math.max(0, Number(sd.lead_hours ?? 2) || 0)) };
    if (!Array.isArray(schedule.holiday_open)) schedule.holiday_open = [];
    schedule.holiday_open = schedule.holiday_open.filter(d => /^\d{4}-\d{2}-\d{2}$/.test(d));
    const { error } = await supabase.from('settings')
      .update({ value: schedule, updated_at: new Date().toISOString() }).eq('key','schedule');
    if (error) return res.status(500).json({ error: error.message });
    return res.status(200).json({ ok:true });
  }

  return res.status(405).json({ error: 'Method not allowed' });
}
