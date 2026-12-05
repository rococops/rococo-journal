// 진료 예약 규칙 공용 함수 — reserve.js(슬롯 조회·접수 검증)와 schedule.js(휴무 목록)가 함께 씀
// 파일 이름이 밑줄(_)로 시작해 Vercel 함수로 세지 않음(Hobby 12개 한도)
//
// 설정(settings 표 key='schedule' 의 value)에 쓰는 항목
//   weekdays, custom_dates, blocked_dates, slot_duration  … 기존 항목
//   same_day: { enabled: false, lead_hours: 2 }             … 당일 예약(기본 끔). 켜면 지금+lead_hours 이후 슬롯만
//   holiday_open: ['YYYY-MM-DD', …]                         … 일요일·공휴일 중 '진료함'으로 바꾼 날짜

// 법정공휴일·대체공휴일·선거일 표(관공서의 공휴일에 관한 규정 기준, 2026-12-05 정리)
// 출처: 인사혁신처 발표·언론 보도(2027년 노동절·제헌절 공휴일 적용, 대체공휴일 7일) — 매년 12월에 다음 해 분을 확인해 덧붙일 것.
// 임시공휴일은 지정될 때 이 표에 추가한다.
export const HOLIDAYS = {
  '2026-12-25': '성탄절',
  '2027-01-01': '신정',
  '2027-02-06': '설날 연휴', '2027-02-07': '설날', '2027-02-08': '설날 연휴', '2027-02-09': '대체공휴일(설날)',
  '2027-03-01': '삼일절',
  '2027-05-01': '노동절', '2027-05-03': '대체공휴일(노동절)',
  '2027-05-05': '어린이날',
  '2027-05-13': '부처님오신날',
  '2027-06-06': '현충일',
  '2027-07-17': '제헌절', '2027-07-19': '대체공휴일(제헌절)',
  '2027-08-15': '광복절', '2027-08-16': '대체공휴일(광복절)',
  '2027-09-14': '추석 연휴', '2027-09-15': '추석', '2027-09-16': '추석 연휴',
  '2027-10-03': '개천절', '2027-10-04': '대체공휴일(개천절)',
  '2027-10-09': '한글날', '2027-10-11': '대체공휴일(한글날)',
  '2027-12-25': '성탄절', '2027-12-27': '대체공휴일(성탄절)',
  // 2028년 앞부분(1년 목록이 넘어가는 구간). 2028년 전체는 2027년 말 정부 발표로 확인
  '2028-01-01': '신정',
  '2028-01-26': '설날 연휴', '2028-01-27': '설날', '2028-01-28': '설날 연휴',
  '2028-03-01': '삼일절',
  '2028-04-12': '제23대 국회의원 선거일',
};

const KST = 9 * 3600 * 1000;
const pad = n => String(n).padStart(2, '0');
const toMin = t => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
const toTime = m => `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;
const dowOf = ymd => new Date(ymd + 'T12:00:00Z').getUTCDay();

export function kstNow(now = Date.now()) {
  const k = new Date(now + KST);
  return { ymd: k.toISOString().slice(0, 10), min: k.getUTCHours() * 60 + k.getUTCMinutes() };
}

// 일요일·공휴일이면 이름, 아니면 null
export function offDayName(ymd) {
  if (HOLIDAYS[ymd]) return HOLIDAYS[ymd];
  return dowOf(ymd) === 0 ? '일요일' : null;
}

// 날짜의 진료 여부와 운영시간. { closed, reason } 또는 { closed:false, cfg:{open,close} }
export function dayStatus(ymd, sch) {
  if ((sch.blocked_dates || []).includes(ymd)) return { closed: true, reason: '휴진일' };
  const custom = (sch.custom_dates || {})[ymd];
  if (custom) return custom.enabled === false ? { closed: true, reason: '휴진' } : { closed: false, cfg: custom };
  const dow = dowOf(ymd);
  const week = sch.weekdays?.[String(dow)];
  const off = offDayName(ymd);
  if (off) {
    if (!(sch.holiday_open || []).includes(ymd)) return { closed: true, reason: off };
    // '진료함'으로 바꾼 날: 그 요일 운영시간, 그 요일이 휴진 요일(일·목 등)이면 월요일 운영시간
    const cfg = week?.enabled ? week : (sch.weekdays?.['1'] || { open: '09:00', close: '18:00' });
    return { closed: false, cfg };
  }
  if (!week?.enabled) return { closed: true, reason: '휴진' };
  return { closed: false, cfg: week };
}

// 예약 가능한 슬롯(이미 찬 슬롯은 빼기 전). 지난 날짜·당일 규칙 반영
export function openSlots(ymd, sch, now = Date.now()) {
  const st = dayStatus(ymd, sch);
  if (st.closed) return { closed: true, reason: st.reason, slots: [] };
  const t = kstNow(now);
  if (ymd < t.ymd) return { closed: true, reason: '지난 날짜', slots: [] };
  let from = 0;
  if (ymd === t.ymd) {
    const sd = sch.same_day || {};
    if (!sd.enabled) return { closed: true, reason: '당일 예약은 전화로 문의해 주세요', slots: [] };
    from = t.min + Math.round((Number(sd.lead_hours) || 0) * 60);
  }
  const dur = sch.slot_duration || 30;
  const slots = [];
  for (let m = toMin(st.cfg.open); m < toMin(st.cfg.close); m += dur) if (m >= from) slots.push(toTime(m));
  return { closed: false, slots };
}

// 앞으로 days일 동안의 일요일·공휴일 목록 [{date, name, open}]
export function upcomingOffDays(sch, days = 366, now = Date.now()) {
  const start = Date.parse(kstNow(now).ymd + 'T12:00:00Z');
  const out = [];
  for (let i = 0; i < days; i++) {
    const ymd = new Date(start + i * 86400000).toISOString().slice(0, 10);
    const name = offDayName(ymd);
    if (name) out.push({ date: ymd, name, open: (sch.holiday_open || []).includes(ymd) });
  }
  return out;
}

// 예약 화면 달력용: 앞으로 days일 중 문 닫는 날짜(일요일·공휴일·휴진 요일·휴진일 모두)
export function closedDates(sch, days = 366, now = Date.now()) {
  const start = Date.parse(kstNow(now).ymd + 'T12:00:00Z');
  const out = [];
  for (let i = 0; i < days; i++) {
    const ymd = new Date(start + i * 86400000).toISOString().slice(0, 10);
    if (dayStatus(ymd, sch).closed) out.push(ymd);
  }
  return out;
}
