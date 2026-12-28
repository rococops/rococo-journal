# 12/28 '병원·수술 정보' 칸 값 넣기. 값마다 원문 문장(find)을 그 쪽 데이터에서 찾아 src를 붙인다.
# 원문 문장을 못 찾으면 멈춘다(숫자를 새로 만들지 않기 위해). 다시 돌려도 결과가 같다.
import json, os, sys
BASE = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'data', 'landing')
INFO = {
 'nose-revision': [
  ('수술시간', '자가늑연골 들린코 교정: 약 1시간 30분~2시간 (늑연골 채취 포함)', '늑연골채취시간 포함해서 대략 1시간 30분 ~ 2시간'),
  ('반창고·실밥', '찝힌코 교정: 코끝 반창고 7일, 실밥은 7일째 제거', '실밥은 7일째 제거합니다'),
  ('재수술 시기', '이전 수술 후 6개월이 지난 뒤', '코재수술은 이전 수술 후 6개월이 지난 뒤에 합니다')],
 'nose-rib-cartilage': [
  ('늑연골 채취', '늑연골을 얻고 봉합하는 데 약 15분', '늑연골을 얻고 봉합하는 데 걸리는 시간은 대략 15분정도'),
  ('수술시간', '들린코 교정 약 1시간 30분~2시간, 복합 수술 약 2시간 30분', '수술시간 : 1시간 30분 - 2시간 회복기간'),
  ('회복', '들린코 교정 1주일, 복합 수술 2주 정도', '회복기간은 2주 정도 생각하시면 됩니다'),
  ('반창고·세안', '1주일 동안 살색 종이반창고, 1주 이후 세안·화장', '1주일 동안은 살색 종이반창고를 붙이고'),
  ('붓기', '코끝 붓기는 최소 1년까지 흡수되며 모양이 좋아짐', '최소 1년까지 지속적으로')],
 'nostril-alar-lowering': [
  ('마취', '수면마취', '수술은 수면마취로 진행하며'),
  ('수술시간', '한쪽 약 20분, 양측 귀 연골+피부 이식 방식 약 40분', '한쪽만 하시는 경우 대략 20분정도'),
  ('절개', '콧구멍 안쪽만 절개, 코 겉으로 드러나는 흉터 없음', '콧구멍 안쪽에만 절개하기 때문에'),
  ('반창고·세안', '코끝 살색 반창고 일주일, 제거 후 세수·화장', '코끝에 살색 반창고를 일주일정도'),
  ('회복', '보통 2주면 일상생활에 큰 지장 없음', '보통 2주 정도면 일상생활에 큰 지장없이'),
  ('붓기', '코끝 붓기는 6~12개월까지 빠짐', '코끝붓기는 6~12개월까지')],
 'nose-scarless': [
  ('마취', '수면마취', '마취 : 수면마취'),
  ('수술시간', '1시간 전후', '수술시간 : 1시간 전후'),
  ('세안·화장', '5일부터', '세안 및 화장 : 5일부터'),
  ('회복', '회복기간 1주일, 코성형만 할 경우 5일이면 출근할 정도로 붓기가 빠짐', '수술 후 5일이면 출근이 가능할 정도로'),
  ('붓기', '코끝 붓기는 1년 6개월까지 줄어듦', '코 끝 붓기는 이후 1년 6개월까지')],
 'nose-hump': [
  ('마취', '수면마취', '수면마취하에'),
  ('수술시간', '1시간 정도', '1시간 정도 걸리는 수술로'),
  ('회복', '멍과 붓기 약 2주, 기본 회복기간 2주', '기본 회복기간은 2주 생각하시면 됩니다'),
  ('붓기', '미세한 잔붓기는 1년 6개월까지', '잔붓기는 1년6개월까지')],
 'nose-male': [
  ('마취', '수면마취 (매부리코 교정·비염 수술 사례)', '수면마취하에 매부리코교정수술')],
 'nostril-reduction': [
  ('수술시간', '약 30~40분 (콧날개·콧구멍 줄이기, V콧구멍 교정 병행)', '수술 시간은 대략 30~40분'),
  ('실밥', '수술 후 일주일째 제거', '수술 후 일주일째 실밥제거')],
 'nostril-alar-base': [
  ('마취', '수면마취', '마취 : 수면마취'),
  ('수술시간', '15~20분', '수술시간 : 15분-20분'),
  ('회복·세안', '회복기간 5일, 세안·화장은 5일부터', '회복기간 : 5일'),
  ('흉터', '실밥 제거 후 6~12개월이면 아주 연한 선만 남음', '6~12개월이 지나면 아주 연한 선만')],
 'nostril-alar-raising': [
  ('마취', '수면마취', '수술은 수면마취로 진행되어'),
  ('수술시간', '한쪽 약 15~20분 (수술법·범위에 따라 20~30분)', '한 쪽 콧날개를 올리는 데 대략 15~20분'),
  ('실밥', '코 안 실밥은 1주일째 제거', '코 안의 실밥은 수술 후 1주일째'),
  ('회복', '반창고 없음, 대부분 다음날부터 일상생활', '다음날부터 큰 불편 없이')],
}
SEO = {
 'nose-revision': ('코재수술 | 재료 선택과 수술 계획, 구축코·들린코·찝힌코 교정 | 강남 압구정 로코코성형외과 성형외과 전문의 김상호',
  '코재수술은 이전 수술과 현재 코 상태에 따라 방법이 달라집니다. 재료 선택 기준, 보형물 제거와 코재수술의 차이, 구축코·들린코 교정 사례를 강남 압구정 로코코성형외과 성형외과 전문의 김상호 원장의 글로 정리했습니다.'),
 'nose-rib-cartilage': ('자가늑연골 코성형 | 늑연골 채취 방법·흉터, 재료 비교, 코끝 수술 | 강남구 압구정 로코코성형외과 성형외과 전문의 김상호',
  None),
 'nostril-alar-lowering': ('비공내리기 수술 | 콧구멍 가리는 수술, M자 콧구멍 유형별 효과와 회복 | 강남 로코코성형외과 성형외과 전문의 김상호',
  None),
}
def find_src(o, needle):
    if isinstance(o, dict):
        if any(isinstance(v, str) and needle in v for v in o.values()) and o.get('src'):
            return o['src']
        for v in o.values():
            r = find_src(v, needle)
            if r: return r
        if any(isinstance(v, list) and any(isinstance(x, str) and needle in x for x in v) for v in o.values()) and o.get('src'):
            return o['src']
        if o.get('steps_src') and any(needle in (x.get('text','') if isinstance(x, dict) else str(x)) for x in o.get('steps', [])):
            return o['steps_src']
    elif isinstance(o, list):
        for v in o:
            r = find_src(v, needle)
            if r: return r
    return None
for name, rows in INFO.items():
    p = os.path.join(BASE, name + '.json'); d = json.load(open(p, encoding='utf-8'))
    out = []
    for label, value, needle in rows:
        src = find_src(d, needle)
        if not src: sys.exit(f'원문 못 찾음: {name} / {needle}')
        out.append({'label': label, 'value': value, 'src': src, 'quote': needle})
    d['surgery_info'] = out
    if name in SEO:
        t, desc = SEO[name]
        d['seo']['title'] = t
        if desc: d['seo']['description'] = desc
    json.dump(d, open(p, 'w', encoding='utf-8'), ensure_ascii=False, indent=2); open(p,'a',encoding='utf-8').write('\n')
    print(name, len(out), [r['src'] for r in out])
