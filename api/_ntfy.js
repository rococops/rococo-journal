// 휴대폰(ntfy) 접수 알림 공용 함수 — consult.js·reserve.js에서 함께 씀
// 파일 이름이 밑줄(_)로 시작해 Vercel 함수로 세지 않음(Hobby 12개 한도)
// ntfy.sh는 공개·비암호화라 본문에 이름·연락처·이메일·환자가 쓴 글·사진을 넣지 않는다.
// 12/28 대표 "중요내용은 같이": 직원(업무폰) 알림에는 종류·부위·희망 날짜/시간만 넣고, 누르면 rococops 관리자의 그 접수 화면(로그인 필요, 주소엔 번호만)이 열린다.

const KST = 9 * 3600 * 1000;

// 목요일 진료 시작일(이 날부터 목 9~18시 진료, 그 전에는 목 휴진)
// 12월 셋째 주 목요일 예정값. 병원 공지·저널 진료시간 표기와 다르면 이 값만 고친다.
export const THURSDAY_OPEN_FROM = '2026-12-17';

// 진료시간(한국시간, 시 단위). 요일 0=일 … 6=토. null = 휴진
// 공휴일(12/25, 1/1, 설·추석 등)은 처리하지 않는다 — 공휴일 접수는 평일처럼 진료시간 안이면 바로 울림.
function clinicHours(kstDate) {
  const dow = kstDate.getUTCDay();
  const ymd = kstDate.toISOString().slice(0, 10);
  if (dow === 0) return null;                                       // 일 휴진
  if (dow === 6) return [9, 16];                                    // 토 9~16시
  if (dow === 4) return ymd >= THURSDAY_OPEN_FROM ? [9, 18] : null; // 목: 시작일 전 휴진
  return [9, 18];                                                   // 월·화·수·금 9~18시
}

// 대표님용: 조용 시간(한국시간 23:00~08:00)에는 다음 08:00에 도착(기존 규칙 그대로)
export function ownerDelay(now = Date.now()) {
  const kst = new Date(now + KST);   // UTC getter로 한국시간 읽기
  const h = kst.getUTCHours();
  if (h >= 8 && h < 23) return null;
  const next = Date.UTC(kst.getUTCFullYear(), kst.getUTCMonth(), kst.getUTCDate() + (h >= 23 ? 1 : 0), 8) - KST;
  return String(Math.floor(next / 1000));
}

// 직원용: 진료시간 밖이면 다음 진료 시작 시각(09:00)에 도착. 진료시간 안이면 null(바로)
export function staffDelay(now = Date.now()) {
  const kst = new Date(now + KST);
  const today = clinicHours(kst);
  const hour = kst.getUTCHours() + kst.getUTCMinutes() / 60;
  if (today && hour >= today[0] && hour < today[1]) return null;
  // 오늘 진료 시작 전이면 오늘, 아니면 다음 날부터 진료일을 찾음(최대 7일)
  for (let add = (today && hour < today[0]) ? 0 : 1; add <= 7; add++) {
    const day = new Date(Date.UTC(kst.getUTCFullYear(), kst.getUTCMonth(), kst.getUTCDate() + add));
    const hours = clinicHours(day);
    if (hours) return String(Math.floor((day.getTime() + hours[0] * 3600 * 1000 - KST) / 1000));
  }
  return null;
}

// 관리자 화면 주소(번호만). key 예: jc:123(저널 상담), jr:45(저널 예약)
export function adminUrl(key) {
  return key ? `https://rococops.com/admin/?p=item&k=${encodeURIComponent(key)}` : '';
}
// 요일 붙인 날짜: '2026-12-30' → '12/30(수)'
export function dateKo(ymd) {
  const d = new Date(`${ymd}T00:00:00Z`);
  if (isNaN(d)) return String(ymd || '');
  return `${d.getUTCMonth() + 1}/${d.getUTCDate()}(${'일월화수목금토'[d.getUTCDay()]})`;
}

async function send(topic, body, delay, title = 'Rococo', click = '') {
  await fetch(`https://ntfy.sh/${topic}`, {
    method: 'POST',
    // 한글 제목은 머리글에 그대로 못 넣어서 RFC 2047 로 감쌈(ntfy 지원)
    headers: { Title: `=?UTF-8?B?${Buffer.from(title, 'utf8').toString('base64')}?=`, Priority: 'high', ...(click ? { Click: click } : {}), ...(delay ? { Delay: delay } : {}) },
    body,
    signal: AbortSignal.timeout(5000)
  });
}

// 대표님 알림과 직원 알림을 따로 보냄. 어느 쪽이 실패해도 다른 쪽·접수에는 영향 없음
// ownerBody: 대표님 주제 본문(기존 문구 그대로), staffBody: 직원 주제 본문("새 상담 1건"처럼 종류·건수만, 2026-12-04 대표)
export async function notifyNew(ownerBody, staffBody, staffTitle = 'Rococo', click = '') {
  try {
    if (process.env.NTFY_TOPIC) await send(process.env.NTFY_TOPIC, ownerBody, ownerDelay());
  } catch (e) {
    console.error('ntfy send error:', e.message);
  }
  try {
    if (process.env.NTFY_STAFF_TOPIC) await send(process.env.NTFY_STAFF_TOPIC, staffBody, staffDelay(), staffTitle, click);
  } catch (e) {
    console.error('ntfy staff send error:', e.message);
  }
}
