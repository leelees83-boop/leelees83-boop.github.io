/* saju-products.js — 한밤사주 유료 상세 풀이 상품표 (2026-12-30 님 작업지시서 19 §4 설계).
   상품 코드 day_deep · month_deep · year_deep. 가격·문구 모두 「미정」(대표님 확정 전). price: null = 판매 안 함.
   12-31 님 "준비중 서비스 엔진 만들어 붙이기": 세 풀이 모두 엔진(saju-more.js)을 붙여 status 'free'(무료 공개)로 열어 둠. 값 받을 땐 다시 가격 확정 → 2중 승인.
   (예전) status 'soon' 인 동안 화면은 "상세 풀이는 유료 · 준비 중" 버튼만 그리고, 상세 문단은 아예 만들지도 싣지도 않아.
   여는 순서: 가격 확정 → catalog.js 에 같은 id 로 등록 → 2중 승인(확인 카드 + 추가 확인) 뒤 status 'open'. */

export const PRODUCTS = Object.freeze({
  day_deep: Object.freeze({ id: 'day_deep', name: '일 심화 풀이', free: '한 줄 무료', price: null /* 미정 */, status: 'free' }),
  month_deep: Object.freeze({ id: 'month_deep', name: '월운 상세 풀이', free: '카드와 흐름 무료', price: null /* 미정 */, status: 'free' }),
  year_deep: Object.freeze({ id: 'year_deep', name: '연운 상세 풀이', free: '카드 한 장 무료', price: null /* 미정 */, status: 'free' }),
});

/** 화면 버튼 글씨 */
export function productLabel(id) {
  const p = PRODUCTS[id];
  if (!p) return '';
  if (p.status === 'free') return p.name + ' 보기';
  return p.name + ' · ' + (p.status === 'open' && p.price ? p.price.toLocaleString('ko-KR') + '원' : '준비 중 · 가격 미정');
}

export default { PRODUCTS, productLabel };
