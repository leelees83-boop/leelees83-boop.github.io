/* saju-products.js — 한밤사주 유료 풀이 상품표.
   12-31 님 (통화) "다른 데서 잠그는 것들은 우리도 적절한 가격 매겨서 잠궈" + "다른 데보다 조금 저렴하게 네가 올려봐, 마음에 안 들면 조정하라고 할게".
   단위: 달파편(1개 = 100원, 타로와 같은 지갑, 유료 달파편에서만 차감 = 꾸미기 아이템과 같은 spendItem).
   무료로 두는 것: 정통 사주·만세력·오행·오늘의 운세·꿈 풀이·행운의 숫자(로그인 없이), 내일/날짜 운세·신년운세(로그인하면). 월운 상세는 01-01부터 달 7개.
   한 번 연 풀이는 같은 사람·같은 범위(날짜·해)면 다시 차감하지 않음(이 기기에 기억). 값 바꾸려면 price만 고치면 됨. */

export const PRODUCTS = Object.freeze({
  day_deep: Object.freeze({ id: 'day_deep', name: '일 심화 풀이', price: 3, status: 'open' }),
  /* 01-01 님 "월운 상세도 금액으로" + "네가 알아서 적절하게": 일 심화(하루) 3 < 월운(한 달) 7 < 연운(한 해) 15 */
  month_deep: Object.freeze({ id: 'month_deep', name: '월운 상세 풀이', price: 7, status: 'open' }),
  year_deep: Object.freeze({ id: 'year_deep', name: '연운 상세 풀이', price: 15, status: 'open' }),
  tojeong: Object.freeze({ id: 'tojeong', name: '토정비결', price: 15, status: 'open' }),
  move: Object.freeze({ id: 'move', name: '이사 날짜', price: 5, status: 'open' }),
  goodday: Object.freeze({ id: 'goodday', name: '좋은 날', price: 5, status: 'open' }),
  /* 12-31 님 "로그인 무료가 너무 후해" → 궁합·대운세운도 달파편 */
  compat: Object.freeze({ id: 'compat', name: '궁합', price: 5, status: 'open' }),
  luck: Object.freeze({ id: 'luck', name: '대운·세운', price: 10, status: 'open' }),
});

export function priceOf(id) { const p = PRODUCTS[id]; return p && p.status === 'open' ? p.price : 0; }

/** 화면 버튼 글씨 */
export function productLabel(id) {
  const p = PRODUCTS[id];
  if (!p) return '';
  if (p.status !== 'open') return p.name + ' 보기';
  return p.name + ' · 달 ' + p.price + '개';
}

export default { PRODUCTS, productLabel, priceOf };
