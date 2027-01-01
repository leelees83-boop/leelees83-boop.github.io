/* config.js — 한밤타로 앱(시험판) 설정. 여기 값만 바꾸면 로그인·결제가 실제로 붙어.
   ⚠ 이 파일은 공개돼. 비밀 키(시크릿 키)는 절대 여기에 넣지 마. 비밀 키는 서버(server/functions)에만. */
window.MT_CONFIG = {
  /* 1) Firebase — 새 프로젝트 만든 뒤 콘솔 '웹 앱 추가'에서 나온 값 붙여 넣기.
        비어 있으면 '시험 로그인'(이 기기에만 저장)으로 돌아가. */
  /* 이 값들은 공개돼도 되는 '웹 앱 주소표'야(비밀 키 아님). 보안은 firestore.rules 와 승인된 도메인이 지켜.
     프로젝트 ID는 modu-tarot 그대로(Firebase는 ID를 못 바꿔). 보이는 이름만 한밤타로. */
  firebase: {
    apiKey: "AIzaSyBos717_KSTDoVHEN14gRYUnepDNU3tGK0",
    authDomain: "modu-tarot.firebaseapp.com",
    projectId: "modu-tarot",
    storageBucket: "modu-tarot.firebasestorage.app",
    messagingSenderId: "244376252232",
    appId: "1:244376252232:web:9e3eb5f64d4cdcde44cd7d"
  },

  /* 2) 로그인 방법. google은 Firebase만 있으면 바로 됨.
        01-01 님 "네이버 카톡 로그인도 추가": 코드는 다 붙어 있고, 아래 값만 켜면 버튼이 나타나 (꺼져 있으면 버튼 자체가 안 보임).
        카카오 = Firebase 'OpenID Connect' 로그인 (Identity Platform 업그레이드 필요). 콘솔에서 만든 제공업체 ID를 kakaoProviderId 에.
        네이버 = OIDC 표준 안내가 없어서 서버(server/functions/naver.js)가 네이버 로그인 → Firebase 맞춤 토큰으로 바꿔 줌. 배포 뒤 naverLogin 주소 넣기.
        순서는 server/README-login.md */
  providers: { google: true, kakao: false, naver: false },
  kakaoProviderId: "oidc.kakao",
  /* 예) https://asia-northeast3-modu-tarot.cloudfunctions.net/naverLogin */
  naverLogin: "",

  /* 3) 토스페이먼츠 결제위젯.
        mode "test" = 실제 돈 안 나감. clientKey는 토스 문서 화면에 공개된 문서용 테스트 키.
        PG 계약 뒤: 개발자센터 > API 키의 live_gck_ 키로 바꾸고 mode "live". */
  toss: {
    mode: "test",
    clientKey: "test_gck_docs_Ovk5rk1EwkEbP0W43n07xlzm"
  },

  /* 4) 결제 승인 서버 주소(Cloud Functions). 비어 있으면 승인 단계는 '시험용 흉내'로만 처리하고
        이용권도 이 기기에만 '시험'으로 붙어. 실제 판매는 이 값이 있어야 해. */
  confirmUrl: "",
  /* 달파편 서버 주소 (server/functions 의 dalApi). 비어 있으면 달파편은 이 기기에만 저장돼 (시험용).
     배포 뒤 나온 주소를 넣어: 예) https://asia-northeast3-modu-tarot.cloudfunctions.net/dalApi */
  dalApi: "",

  /* 5) 매일 아침 7시 웹 푸시 (2026-12-30). 둘 다 채워야 설정의 알림 스위치가 켜져. 하나라도 비면 「준비 중」.
        vapidPublicKey = 공개 키(여기 넣어도 됨). 비밀 키는 절대 여기 말고 Firebase 시크릿 VAPID_PRIVATE_KEY 에만.
        pushApi = 배포 뒤 나온 pushApi 주소. 예) https://asia-northeast3-modu-tarot.cloudfunctions.net/pushApi */
  push: { vapidPublicKey: "", pushApi: "" },

  /* 로그인 전 맛보기 뽑기 횟수 / 오늘의 한 장 하루 무료 횟수 (2026-12-25 v2: 1 / 1) */
  guestTrial: 1,
  freePerDay: 1
};
