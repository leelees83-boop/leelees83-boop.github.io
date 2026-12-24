# 한밤타로 — 로그인·결제 뼈대 (2026-12-24)

한 사이트: 메인 `/hanbam-tarot/` + 상점·마이페이지 등 메뉴 `/hanbam-tarot/menu.html` (옛 m/ 는 메인으로 이동)

## 지금 되는 것 (설정 없이)
- 메뉴 8개: 상점 · 이벤트 · 마이페이지 · 튜토리얼 · 공지사항 · 고객센터 | 설정 · 약관
- 아래 탭(뽑기·상점·이벤트·마이페이지·더보기), 홈 화면에 추가하면 주소창 없이 앱처럼 열림 (manifest + sw.js, 범위 /hanbam-tarot/ 만)
- 시험 로그인(이 기기에만) → 기기 기록 이전 표시
- 상점 → 결제(토스 테스트 위젯) → 성공/실패 화면 → 시험 이용권이 이 기기에만 붙음. 실제 돈 안 나감

## 실제로 켜는 순서 (승인 필요한 것)
1. Firebase 프로젝트: 님이 만든 `modu-tarot` 사용 (웹 앱 값은 `config.js` 에 이미 넣음, 2026-12-24).
   콘솔에서 할 것:
   - 프로젝트 설정 > 일반 > 프로젝트 이름 → 한밤타로 (ID `modu-tarot` 은 못 바꿈, 그대로 둬도 됨)
   - Authentication > 시작하기 > 로그인 방법 > Google 사용 설정 (지원 이메일 고르기, 공개용 이름 한밤타로)
   - Authentication > 설정 > 승인된 도메인 > `leelees83-boop.github.io` 추가
   - Firestore Database > 데이터베이스 만들기 > 위치 asia-northeast3(서울) > 프로덕션 모드
2. `server/firestore.rules` 내용을 Firestore > 규칙 에 붙여 넣고 게시.
3. 토스페이먼츠 가맹 계약(사업자등록증·통신판매업 신고증) → 개발자센터에서 결제위젯 키 받기.
4. 승인 서버 배포 (Blaze 요금제 필요):
   ```
   cd server/functions && cp ../../catalog.js ./catalog.js && npm install
   firebase functions:secrets:set TOSS_SECRET_KEY   # test_gsk_ 또는 live_gsk_
   firebase deploy --only functions
   ```
   나온 confirmPayment 주소를 `config.js` 의 confirmUrl 에.
5. 라이브 키로 바꿀 때: config.js 의 toss.clientKey → live_gck_…, mode → "live".
6. 약관 화면에 사업자 정보·환불 기준 채우기.

## 카카오·네이버 로그인
버튼 자리만 있음. Firebase 기본 제공자가 아니라서 서버에서 맞춤 토큰을 만들어야 함(또는 Identity Platform OIDC). Google 다음 단계.

## 아직 라이브 홈에 안 붙인 것
- 로그인 전 맛보기 1장 제한 (`MTAuth.guestTrialLeft()` 준비됨)
- 무료 2번 뒤 추가 뽑기 차감 (서버 `useCredit` 준비됨)
- 산 덱/테두리/뒷면만 고를 수 있게 막기
