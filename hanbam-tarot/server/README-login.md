# 카카오·네이버 로그인 켜는 순서 (01-01)

코드는 다 붙어 있어. 아래를 님이 한 뒤 `config.js` 값만 켜면 로그인 창에 버튼이 나타나. 켜기 전에는 버튼이 아예 안 보여.
비밀 값(Client Secret)은 채팅·코드에 쓰지 말고 님이 콘솔/터미널에 직접 넣어.

## 카카오 (서버 없이 됨)
1. developers.kakao.com → 내 애플리케이션 → 앱 만들기 (이미 공유 키용으로 만들었으면 같은 앱)
2. 카카오 로그인 → 활성화 ON, **OpenID Connect ON**, Redirect URI 에 `https://modu-tarot.firebaseapp.com/__/auth/handler` 추가
3. 보안 → Client Secret 만들기·사용 ON (코드 방식에 필요)
4. Firebase 콘솔 → Authentication 을 **Identity Platform 으로 업그레이드** (OIDC는 업그레이드한 프로젝트에서만 돼 — Firebase 공식 문서)
5. Authentication → 로그인 방법 → 새 제공업체 → OpenID Connect → 코드 흐름
   - 이름: kakao (→ 제공업체 ID `oidc.kakao`)
   - 클라이언트 ID: 카카오 **REST API 키**, 발급자(issuer): `https://kauth.kakao.com`, 클라이언트 보안 비밀: 3번 Client Secret
6. 나한테 "카카오 켜" → `config.js` 의 `providers.kakao` 를 true 로 바꿔 올림

## 네이버 (서버 필요)
1. developers.naver.com → Application 등록 → 네이버 로그인, 서비스 URL `https://leelees83-boop.github.io`,
   Callback URL `https://asia-northeast3-modu-tarot.cloudfunctions.net/naverCallback`
2. 터미널(server/functions): `firebase functions:secrets:set NAVER_CLIENT_ID`, `NAVER_CLIENT_SECRET`, `NAVER_STATE_KEY`(아무 긴 글자)
3. Google Cloud IAM → 함수 실행 서비스 계정에 **Service Account Token Creator** 역할 추가 (맞춤 토큰 만들 때 필요)
4. `firebase deploy --only functions:naverLogin,functions:naverCallback` (Blaze 요금제 필요 — 서버 README 와 같음)
5. 나한테 "네이버 켜" → `config.js` 의 `naverLogin` 주소 + `providers.naver` true 로 올림

## 확인 못 한 것
- 네이버 로그인 주소·요청 형식은 네이버 명세와 배포 전에 한 번 더 맞춰 봐야 함 (naver.js 맨 위 주석)
- Identity Platform 업그레이드에 결제 계정 연결이 필요한지는 확인 불가
- 카카오톡 안 브라우저에서 팝업이 막히면 화면 전환 방식으로 자동 전환되게 해 둠 (실기기 미확인)
