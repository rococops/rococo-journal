import { createClient } from '@supabase/supabase-js';
import { verifyTurnstile } from './_turnstile.js';
import { notifyNew, adminUrl, dateKo } from './_ntfy.js';   // 대표님·직원 휴대폰 알림(지연 규칙 포함)
import { openSlots } from './_reserve_rules.js';   // 휴무일(일요일·공휴일)·당일 예약 규칙
import { cleanSource, insertWithSource } from './_source.js';
import { cleanPhone } from './_phone.js';   // 전화번호 정리(+82·띄어쓰기 허용)   // 유입 경로(첫 방문 referrer·UTM·채널)

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_KEY);

async function loadSchedule() {
  const { data: row } = await supabase.from('settings').select('value').eq('key','schedule').single();
  return row?.value || {};
}

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') return res.status(200).end();

  if (req.method === 'GET') {
    const { date } = req.query;
    if (!date) return res.status(400).json({ error: 'date 필요' });

    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return res.status(400).json({ error: '날짜 형식 오류' });
    const sch = await loadSchedule();
    // 휴진일·일요일·공휴일·지난 날짜·당일(설정에 따라) 처리는 _reserve_rules.js
    const open = openSlots(date, sch);
    if (open.closed) return res.status(200).json({ ok:true, slots:[], closed:true, reason: open.reason });
    const slots = open.slots;

    const { data: booked } = await supabase
      .from('reservations').select('time').eq('date', date).neq('status','cancelled');
    const bookedSet = new Set((booked||[]).map(r => r.time));

    return res.status(200).json({ ok:true, slots: slots.filter(s => !bookedSet.has(s)) });
  }

  if (req.method === 'POST') {
    const { name, contact_method, visit_type, category, date, time } = req.body || {};
    if (!name||!(req.body||{}).phone||!contact_method||!visit_type||!category||!date||!time) {
      return res.status(400).json({ error: '필수 항목이 누락되었습니다.' });
    }
    // 예약은 전화·카카오톡만(둘 다 전화번호로 연락)
    if (!['전화', '카카오톡'].includes(contact_method)) {
      return res.status(400).json({ error: '연락 방법을 다시 골라주세요.' });
    }
    const phone = cleanPhone(req.body.phone);
    if (!phone) return res.status(400).json({ error: '전화번호를 다시 확인해주세요. (예: 010-1234-5678)' });

    const ip = (req.headers['x-forwarded-for'] || '').split(',')[0].trim() || null;
    const captcha = await verifyTurnstile((req.body || {}).captcha, ip);
    if (!captcha.ok) {
      console.warn('캡차 실패:', captcha.reason);
      return res.status(400).json({ error: '자동 등록 방지 확인을 마친 뒤 다시 눌러주세요.' });
    }

    // 화면을 거치지 않은 요청도 막도록 서버에서 다시 확인(휴무일·당일 규칙·운영시간 밖 시간)
    const open = /^\d{4}-\d{2}-\d{2}$/.test(date) ? openSlots(date, await loadSchedule()) : { closed: true, slots: [] };
    if (open.closed || !open.slots.includes(time)) {
      return res.status(400).json({ error: '선택하신 날짜·시간은 예약할 수 없습니다. 다른 시간을 선택해주세요.' });
    }

    const { data: dup } = await supabase
      .from('reservations').select('id').eq('date',date).eq('time',time).neq('status','cancelled');
    if (dup?.length) return res.status(409).json({ error: '이미 예약된 시간입니다. 다른 시간을 선택해주세요.' });

    const { data: insRows, error } = await insertWithSource(supabase, 'reservations',
      { name, phone, contact_method, visit_type, category, date, time }, cleanSource((req.body || {}).src));
    if (error) return res.status(500).json({ error: error.message });
    // 휴대폰(ntfy) 알림 — 건수·종류만(이름·연락처·내용 금지). 대표님(NTFY_TOPIC)·직원(NTFY_STAFF_TOPIC, 있을 때만) 따로 보내고 실패해도 접수에 영향 없음
    await notifyNew('[저널] 새 진료 예약 도착', `${category} · ${dateKo(date)} ${time} 희망 · ${visit_type}`, '저널 예약 1건', adminUrl(insRows?.[0]?.id ? `jr:${insRows[0].id}` : ''));
    return res.status(200).json({ ok:true });
  }

  return res.status(405).json({ error: 'Method not allowed' });
}
