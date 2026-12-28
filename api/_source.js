// 상담·예약 '유입 경로' 공용 함수 — consult.js·reserve.js·stats.js에서 함께 씀
// 파일 이름이 밑줄(_)로 시작해 Vercel 함수로 세지 않음(Hobby 12개 한도)
//
// 브라우저(js/main.js)가 첫 방문 때 저장해 둔 값을 폼 전송 때 body.src 로 보냄:
//   { ref: 'blog.naver.com/rococops/123', us, um, uc, land: '/nose/...' }
// 개인정보는 없음(어디서 왔는지·처음 본 페이지만). 채널은 브라우저 값을 믿지 않고 여기서 다시 계산.
//
// DB 칸(api/_inquiry_source.sql로 추가): first_referrer, landing_path, utm_source, utm_medium, utm_campaign, channel

// 채널 코드 → 관리자 화면 이름(순서 = 표의 행 순서)
export const CHANNELS = {
  naver_blog: '네이버 블로그',
  tistory: '티스토리',
  ameba: '아메바(일본)',
  youtube: '유튜브(쇼츠)',
  youtube_jp: '유튜브 쇼츠(일본)',
  gangnamunni: '강남언니',
  naver_place: '네이버 플레이스',
  modoodoc: '모두닥',
  naver_search: '네이버 검색',
  google_search: '구글 검색',
  rococops: '본원 홈페이지',
  direct: '직접 방문',
  other: '기타',
  unknown: '확인 불가'
};

// utm_source 값 → 채널 (규칙표: 관리자\유입추적_UTM규칙_1209.md)
const UTM_MAP = {
  naver_blog: 'naver_blog', naverblog: 'naver_blog',
  tistory: 'tistory',
  ameba: 'ameba', ameblo: 'ameba',
  youtube: 'youtube', shorts: 'youtube', yt: 'youtube',
  youtube_jp: 'youtube_jp', yt_jp: 'youtube_jp',
  gangnamunni: 'gangnamunni', unni: 'gangnamunni',
  naver_place: 'naver_place', modoodoc: 'modoodoc',
  naver: 'naver_search',
  google: 'google_search',
  rococops: 'rococops'
};

// 문자열 정리 — 글자 수 제한, 줄바꿈·제어문자 제거
function clip(v, max) {
  if (typeof v !== 'string') return null;
  const s = v.replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, max);
  return s || null;
}

// UTM 값은 소문자·영문/숫자/_-. 만
function cleanUtm(v) {
  const s = clip(v, 60);
  if (!s) return null;
  const t = s.toLowerCase().replace(/[^a-z0-9_.\-]/g, '');
  return t || null;
}

// referrer → '도메인+경로'만(쿼리·#·로그인 정보 제거). 검색어(쿼리)는 남기지 않음
function cleanReferrer(v) {
  const s = clip(v, 500);
  if (!s) return null;
  try {
    const u = new URL(/^[a-z]+:\/\//i.test(s) ? s : 'https://' + s);
    if (!/^https?:$/.test(u.protocol)) return null;
    return (u.hostname.replace(/^www\./, '') + u.pathname).slice(0, 200);
  } catch (e) {
    return null;
  }
}

// 첫 방문 페이지 — 사이트 안 경로만
function cleanLanding(v) {
  const s = clip(v, 300);
  if (!s || s[0] !== '/') return null;
  return s.split(/[?#]/)[0].slice(0, 200);
}

// referrer 도메인으로 채널 판단 (UTM이 없을 때)
function channelFromReferrer(ref) {
  if (!ref) return 'direct';
  const host = ref.split('/')[0].toLowerCase();
  const is = (d) => host === d || host.endsWith('.' + d);
  if (is('blog.naver.com')) return 'naver_blog';
  if (is('tistory.com')) return 'tistory';
  if (is('ameblo.jp') || is('ameba.jp')) return 'ameba';
  if (is('youtube.com') || is('youtu.be')) return 'youtube';
  if (is('gangnamunni.com')) return 'gangnamunni';
  // 플레이스·지도는 네이버 검색보다 먼저 판정
  if (is('place.naver.com') || is('map.naver.com')) return 'naver_place';
  if (is('modoodoc.com')) return 'modoodoc';
  if (is('search.naver.com') || host === 'naver.com' || host === 'm.naver.com') return 'naver_search';
  if (/^(.+\.)?google\.[a-z.]+$/.test(host)) return 'google_search';
  if (is('rococops.com') && !is('journal.rococops.com')) return 'rococops';
  if (is('journal.rococops.com') || host.endsWith('github.io')) return 'unknown'; // 사이트 안에서 넘어옴(첫 페이지 기록 없음)
  return 'other';
}

// 브라우저가 보낸 src → DB에 넣을 칸들
export function cleanSource(src) {
  const s = src && typeof src === 'object' ? src : {};
  const row = {
    first_referrer: cleanReferrer(s.ref),
    landing_path: cleanLanding(s.land),
    utm_source: cleanUtm(s.us),
    utm_medium: cleanUtm(s.um),
    utm_campaign: cleanUtm(s.uc)
  };
  // UTM 우선, 없으면 referrer 도메인. 알 수 없는 utm_source는 '기타'(원래 값은 utm_source 칸에 남음)
  if (row.utm_source) row.channel = UTM_MAP[row.utm_source] || 'other';
  else if (s.internal) row.channel = 'unknown';
  else row.channel = channelFromReferrer(row.first_referrer);
  return row;
}

// 유입 칸을 붙여 insert. DB에 칸이 아직 없으면(SQL 실행 전) 칸을 빼고 다시 넣어 접수는 늘 성공
export async function insertWithSource(supabase, table, row, srcRow) {
  const first = await supabase.from(table).insert({ ...row, ...srcRow }).select('id');   // 12/28: 알림에서 관리자 화면을 열려고 번호를 받음
  if (!first.error) return first;
  const msg = `${first.error.code || ''} ${first.error.message || ''}`;
  if (/PGRST204|42703|column/i.test(msg)) {
    console.warn(`${table}: 유입 칸 없음 — 칸 빼고 저장(api/_inquiry_source.sql 실행 필요)`);
    return supabase.from(table).insert(row).select('id');
  }
  return first;
}
