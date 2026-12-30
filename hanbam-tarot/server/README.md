# 한밤타로 서버 — Firestore + Cloud Functions (2026-12-25, 아직 배포 안 함)

지금 사이트는 서버 없이도 돌아감: 달파편은 각자 기기에만 저장(시험용).
아래를 끝내고 `config.js` 에 주소 두 개를 넣으면 달파편 잔액·달 칸·별·초대 보상이 서버(Firestore)로 옮겨 가고, 화면에서 숫자를 고쳐도 안 바뀜.

## 들어 있는 것
| 파일 | 하는 일 |
|---|---|
| `firestore.rules` | 내 것만 읽기. 잔액·칸·보상·주문은 서버만 씀 |
| `functions/index.js` | `confirmPayment` 결제 승인 → 달파편 충전 / `dalApi` 차감·칸·별·친구 뽑기 5회·초대 보상 / `tossWebhook` 결제 취소 → 차감 |
| `../dalcore.js` | 계산 규칙 한 벌 (화면과 서버가 같이 씀. 배포 때 자동 복사) |
| `firebase.json`, `.firebaserc` | 배포 설정 (프로젝트 `modu-tarot`, 서울 asia-northeast3) |

초대 보상 막는 것: 같은 친구 한 번(invites/{친구uid} 하나), 내 링크로 내가 받기, 초대한 사람과 같은 기기에서 만든 계정, 한 기기에서 두 번, 가입 30분 지난 계정.
기기 확인은 브라우저 저장값이라 지우면 우회될 수 있어. 휴대폰 번호 확인은 구글 로그인에는 없음(나중에 본인인증 붙이면 더 단단해짐).

## 님이 콘솔에서 할 일 (순서대로)
1. **Firestore 만들기**: Firebase 콘솔 > 한밤타로 > 빌드 > Firestore Database > 데이터베이스 만들기 → 위치 `asia-northeast3 (서울)` → **프로덕션 모드** → 만들기.
   위치는 나중에 못 바꿔.
2. **규칙 게시**: Firestore Database > 규칙 탭 → 안에 있는 글 전부 지우고 `server/firestore.rules` 내용 붙여 넣기 → 게시.
3. **Blaze 요금제**: 콘솔 왼쪽 아래 요금제 > 업그레이드 > Blaze(사용한 만큼) → 결제 카드 등록.
   이유: 서버 함수(Cloud Functions)는 Blaze 요금제여야 배포돼. 무료 사용량 안에서는 청구 0원이고, 넘으면 쓴 만큼만.
   예산 알림: Google Cloud 콘솔 > 결제 > 예산 및 알림 에서 월 1,000원 같은 알림을 걸어 두면 안심.
4. **토스 비밀 키·배포** (컴퓨터에서 한 번, 내가 옆에서 도와줄 수 있어):
   ```
   npm install -g firebase-tools
   firebase login
   cd hanbam-tarot/server/functions && npm install && cd ..
   firebase functions:secrets:set TOSS_SECRET_KEY      ← 토스 개발자센터의 결제위젯 시크릿 키(test_gsk_… 또는 live_gsk_…) 붙여 넣기
   firebase deploy --only functions
   ```
   끝나면 주소가 3개 나와 (confirmPayment, dalApi, tossWebhook).
5. **주소 넣기**: 나온 confirmPayment·dalApi 주소를 나한테 주면 `config.js` 의 `confirmUrl`, `dalApi` 에 넣어서 올릴게.
6. **(정식 판매 때) 토스 웹훅**: 토스 개발자센터 > 웹훅 > 등록 → tossWebhook 주소, 이벤트 `PAYMENT_STATUS_CHANGED`. 결제 취소·환불 때 잔액과 달 칸을 자동으로 빼.

비밀 키는 채팅·코드·config.js 에 절대 넣지 마. 4번 명령에서 님이 직접 붙여 넣기.

## 서버 API (dalApi, POST + 로그인 토큰)
- `state` 지갑 받기(첫 호출 때 초대 코드 만듦) · `spend {type}` 차감(무료 먼저, 쓴 만큼 칸) · `record {card,type,extra}` 별 켜기 + 초대받은 친구 첫 카드면 초대한 사람 +5
- `friend` 친구 뽑아 주기 1회(하루 5) · `invite_join {code}` 초대 링크로 새로 가입 +10

## 아직 남은 것
- 부분환불 수수료 % (약관 자리만 있음)
- 토스 가맹 계약(사업자 서류) 뒤 라이브 키: `config.js` toss.clientKey → live_gck_…, mode → "live"
- 카카오·네이버 로그인: 버튼 자리만


## 매일 아침 7시 웹 푸시 (2026-12-30 추가, 아직 배포 안 함)

함수: `pushApi`(구독 저장·해제) · `dailyPush`(07:00 오늘의 한 장) · `dailySajuPush`(07:00 한밤사주, 지금은 준비 중이라 안 보냄) · `pushTest`(본인 시험 발송). 코드는 `functions/push.js`.

1. **VAPID 키 한 쌍 만들기** (님 컴퓨터에서, 한 번만): `cd server/functions && npm install && npx web-push generate-vapid-keys`
   - 나온 **Public Key** → 화면 `config.js` 의 `push.vapidPublicKey` 에 넣기 (공개돼도 됨)
   - 나온 **Private Key** → 절대 파일·채팅에 붙이지 말고 바로 다음 줄에서 시크릿으로만
2. **비밀 키 넣기**: `firebase functions:secrets:set VAPID_PRIVATE_KEY` → 물어보면 Private Key 붙여 넣기
3. **연락 메일**: `functions/push.js` 맨 위 `VAPID_SUBJECT = "mailto:CHANGE_ME@example.com"` 을 님 메일로 바꾸기
4. **배포**: `firebase deploy --only functions:pushApi,functions:dailyPush,functions:dailySajuPush,functions:pushTest,firestore:rules`
   - 예약 함수(dailyPush)는 Cloud Scheduler 를 써서 Blaze 요금제가 필요해
5. **주소 넣기**: 나온 pushApi 주소 → `config.js` 의 `push.pushApi`. (pushTest 는 같은 주소에서 이름만 바뀐 걸로 자동 계산)
6. **시험**: 휴대폰에서 마이 > 설정 > 「매일 아침 7시 · 오늘의 한 장」 켜기 → 「시험 알림 보내기」. 아이폰은 홈 화면에 추가한 앱에서만 돼.
