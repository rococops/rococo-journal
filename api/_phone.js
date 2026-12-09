// 전화번호 정리 공용 함수 — consult.js·reserve.js (화면 counsel/online·reserve와 같은 규칙)
// 파일 이름이 밑줄(_)로 시작해 Vercel 함수로 세지 않음(Hobby 12개 한도)

// 띄어쓰기·점·괄호·하이픈 제거, +82 10… → 010…  → 국내 번호(0으로 시작 9~11자리)면 '010-1234-5678' 꼴, 아니면 null
export function cleanPhone(v) {
  let d = String(v || '').replace(/[^\d+]/g, '');
  if (d.startsWith('+82')) d = '0' + d.slice(3).replace(/^0/, '');
  else if (d.startsWith('82') && d.length >= 11) d = '0' + d.slice(2).replace(/^0/, '');
  d = d.replace(/\D/g, '');
  if (!/^0\d{8,10}$/.test(d)) return null;
  return d.replace(/^(02)(\d{3,4})(\d{4})$/, '$1-$2-$3').replace(/^(0\d{2})(\d{3,4})(\d{4})$/, '$1-$2-$3');
}
