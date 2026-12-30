# 한밤사주 계산 엔진 API 문서 (`saju/docs/engine-api.md`)

- 작성: 2026-12-30 · 1팀장
- 대상: `saju/` 아래 구현된 계산 엔진 6개 산출물
- 근거 규격: `0-16-engine-blueprint.md`, `1-03-manse-engine-spec.md`, `2-09-luck-cycle-and-relation-schema.md`, `3-04-reading-tone-and-structure.md`
- 코어: **`manseryeok@2.0.0`** (npm 패키지명 `manseryeok`, 저장소 `yhj1024/manseryeok`, MIT © Yoohyojun, KASI 정본)

---

## 0. 파일 지도

```
saju/
├─ package.json                       "type":"module", dependency manseryeok@2.0.0 고정
├─ package-lock.json                  의존성: node_modules/manseryeok 단일
├─ scripts/build-vendor.mjs           npm dist(CJS) → 브라우저용 ESM 번들 생성기
├─ js/
│  ├─ vendor/manseryeok-2.0.0.esm.js  npm manseryeok@2.0.0 dist를 감싼 단일 ESM 번들(82,666 bytes, gzip ≈ 25.9KB)
│  ├─ saju-extra.js                   십신·십이운성·지장간·형충회합·대표 신살 8종 순수 표 (saju-extra@1)
│  ├─ saju-engine.js                  compute(input) → SajuOutput (manseryeok 래퍼)
│  ├─ saju-luck.js                    luck() · compat() · yearLuck() · monthLucks() · weekOneLine()
│  └─ saju-menus.js                   menu(id, ctx) → MenuResult 12개 + 문구 lint + localStorage 기록
├─ tests/verify-saju.mjs              T1~T14 + 메뉴 12개 스모크 + 문구·정적 검사 (39개 테스트)
└─ docs/engine-api.md                 이 문서
```

실행:

```bash
cd saju
npm install            # manseryeok@2.0.0 설치 (이미 node_modules 포함)
npm run build:vendor   # (선택) npm dist에서 벤더 ESM 번들 재생성
npm test               # node tests/verify-saju.mjs — 39/39 PASS
```

- Node 요구: `engines.node >= 18` (검증은 Node v22.14.0에서 수행).
- 브라우저: `<script type="module">`로 `js/*.js`를 바로 import 한다. 빌드 도구·트랜스파일러 불필요(ES2020 문법만 사용, 번들러 의존성 0).

---

## 1. 실제 `manseryeok` 패키지·API 확인 결과

| 항목 | 확인 내용 |
|---|---|
| npm 패키지명 | `manseryeok` (스코프 없는 이름. `yhj1024/manseryeok`는 GitHub 저장소 경로) |
| 버전 | `2.0.0` (`latest`, 2026-06-11 게시. 이전 1.0.0·1.0.1 존재) |
| 라이선스 / 저자 | MIT © Yoohyojun |
| 저장소 | `https://github.com/yhj1024/manseryeok` |
| 모듈 형식 | `main: dist/index.js` — **CommonJS 단일** . `module`/`exports.import` 없음 → 브라우저 ESM 직접 import 불가 |
| 타입 | `types: dist/index.d.ts` (TypeScript) |
| 런타임 의존성 | **0** (`dependencies` 없음. `lunar-javascript`는 `devDependencies`의 교차검증용) |
| 배포 크기 | npm unpacked 127,579 bytes (dist JS ≈ 79KB + .d.ts), 벤더 ESM 번들 82,666 bytes · gzip 25,944 bytes |
| 내장 데이터 | 24절기 절입 보정표 1800~2300(KASI와 분 단위 일치 검증), 음력 1391~2049 KASI 정본(2050~2100 천문), IANA Asia/Seoul 표준시·서머타임 표, 일주 60갑자 anchor(1992-10-24 = 계유일) |

### 1-1. 사용한 공개 API (dist/index.d.ts와 대조)

- `calculateFourPillars(birthInfo) → FourPillarsDetail`
  - 입력: `{ year, month, day, hour, minute, isLunar?, isLeapMonth?, trueSolarTime?, dayBoundary?, gender? }`
  - `trueSolarTime`: `{ longitude?, applyEquationOfTime?, applyHistoricalDst? }` — **지정하지 않으면 보정 없음**(입력 = KST 벽시계, 과거 서머타임 미반영)
  - 반환: `year/month/day/hour` 각 `{ heavenlyStem, earthlyBranch }`, `*String`, `*Hanja`, `tenGods{year,month,day,hour}`, `voidBranches[2]`, `luckPillars?` (`{forward, startAge, startYears, startMonths, startDays, pillars[{age, pillar, korean}]}`)
- `getTenGod(dayMaster, target)` / `getBranchTenGod(dayMaster, branch)`
- `lunarToSolar(y, m, d, isLeapMonth)` / `solarToLunar(y, m, d)`
- `getSolarTerm(year, index)` / `getSolarTermsOfYear(year)` — index 0=소한, **2=입춘**, 4=경칩 … 22=대설(짝수 인덱스가 절(節)). `date`는 절입의 절대 순간(UTC `Date`)
- `getHeavenlyStemElement` / `getEarthlyBranchElement` / `getHeavenlyStemYinYang` / `getEarthlyBranchYinYang`
- `equationOfTimeMinutes(instantUTCms)`
- 상수 `HEAVENLY_STEMS`, `EARTHLY_BRANCHES`, `SOLAR_TERM_NAMES` 등

### 1-2. 브라우저 번들·ESM 사용 방법

`saju` npm 패키지에는 ESM 빌드가 없어서, **npm dist를 수정 없이 감싼 단일 ESM 번들**을 `scripts/build-vendor.mjs`로 생성해 `js/vendor/manseryeok-2.0.0.esm.js`에 두었다.

- 원본 17개 CJS 모듈(`index.js`, `pillars.js`, `astro/*`, `calendar/*`, `features/*`, `time/*`, `constants.js`, `elements.js`, `ganji.js`, `validation.js`)을 각각 함수 스코프로 감싸고, `require('./x')`를 내부 모듈 ID로 정규화했다.
- `index.js`의 공개 export 30개를 ESM named export로 노출한다(`calculateFourPillars`, `getSolarTerm`, `solarToLunar`, …) + `default`.
- 외부 import·Node `require` 없음. 브라우저 `<script type="module">`과 Node ESM 양쪽에서 동일하게 동작한다.
- 검증: `PKG-1` — 벤더 번들 결과(사주·십신·공망·절기·음력)가 `node_modules/manseryeok/dist/index.js` 결과와 동일함을 테스트로 확인.
- 번들 재생성: `npm run build:vendor` (원본 `node_modules/manseryeok/dist`만 읽는다).
- 번들러(webpack/Vite 등)를 쓰는 환경이라면 `js/vendor/...` 대신 `import * as m from 'manseryeok'`로 바꿔도 공개 API가 동일하다.

### 1-3. `lunar-javascript` 미사용 확인

- `saju/package.json` dependencies: `{ "manseryeok": "2.0.0" }` 단일. `package-lock.json`의 node_modules 항목도 `node_modules/manseryeok` 하나뿐이며 `lunar-javascript` 문자열이 없다.
- `manseryeok@2.0.0`을 설치하면 `node_modules/manseryeok` 하나만 들어오고(런타임 의존성 0), `dist` 코드 어디에도 `require('lunar-javascript')`/`import`가 없다. `lunar-javascript`는 manseryeok의 `devDependencies`(개발 시 교차검증용)로만 표기된다.
- 참고(투명성): manseryeok의 `dist/astro/solar-terms-data.js` 상단 주석에는 임베드된 절기 보정표(1800~2300, 분 단위)를 **개발 시점에** 6tail/lunar-javascript 천문 계산값에서 추출해 KASI와 분 단위 대조했다고 적혀 있고, `dist/calendar/lunar-data.js` 주석에는 KASI 미제공 구간(2050~2100)만 6tail 천문 기준이라고 적혀 있다. 둘 다 **정적 데이터**이며 런타임에 lunar-javascript 코드를 쓰지 않는다. UTC+8 기준 변환도 하지 않는다(한국 KST·KASI 기준).
- 1997년 설날이 `1997-02-08`(중국 기준 02-07과 다름)로 나오는 것을 T2로 확인했다.

---

## 2. 공개 API 시그니처

### 2-1. `saju-engine.js`

```js
import { compute, normalizeInput, ensureOutput, conventionBadges, dayMasterOf, pillarList } from './saju-engine.js';

compute(input: SajuInput): SajuOutput      // 잘못된 입력은 한국어 RangeError
normalizeInput(input): NormalizedInput     // 검증 + 기본값 적용(출력 meta.input에 그대로 실림)
ensureOutput(SajuOutput | SajuInput): SajuOutput
conventionBadges(output): string[]         // '진태양시 11:18', '자정 경계', '절기 기준 KASI 정본' …
dayMasterOf(output): { stem, hanja, element, yinYang, kor }
pillarList(output): [{ key:'year'|'month'|'day'|'hour', stem, branch }]
// 유틸(운·테스트용)
sajuYearOfInstant(utcMs, calendarYear) → 사주 연도(입춘 경계)
sajuYearOfSolarDate(y, m, d) → 사주 연도
yearGanjiOfSajuYear(sajuYear) → { stem, branch, hanja, kor }
monthGanjiOf(sajuYear, monthNumber 1~12) → { stem, branch, hanja, kor }  // 오호둔
termInstantMs(year, index) → UTC ms
termsAround(year) → 절기 72개(전후 1년)
formatKstDate(ms) / formatKstDateTime(ms) / formatKstTime(ms)
koreaStandardOffsetMin(y,mo,d) / isKoreaDst(y,mo,d,h) / koreaCivilOffsetMin(y,mo,d,h)
// 상수: ENGINE='manseryeok@2.0', ENGINE_PACKAGE='manseryeok', ENGINE_VERSION='2.0.0',
//       SCHEMA_VERSION='saju-1', EXTRA_TABLES='saju-extra@1', YEAR_MIN=1800, YEAR_MAX=2100,
//       DEFAULT_LONGITUDE=127.5
```

### 2-2. `saju-extra.js` (순수 데이터 표)

```js
import {
  EXTRA_VERSION, EXTRA_CONVENTIONS,
  STEMS, BRANCHES, STEMS_HANJA, BRANCHES_HANJA, ELEMENTS, ELEMENT_KEY, ELEMENT_INFO,
  TEN_GODS, TEN_GOD_INFO,
  HIDDEN_STEMS, hiddenStemsOf(branch),
  TWELVE_STAGES, TWELVE_STAGES_HANJA, TWELVE_STAGE_TABLE, twelveStageOf(dayStem, branch),
  CHEONGAN_HAP, CHEONGAN_CHUNG, JIJI_YUKHAP, JIJI_SAMHAP, JIJI_CHUNG, JIJI_HYEONG, JIJI_PA, JIJI_HAE,
  relationsBetween(pillarA, pillarB), chartRelations(positions), relationLabelsTo(target, others),
  SINSAL_8, SINSAL_TARGETS, CHEONEUL_BY_DAY_STEM, MUNCHANG_BY_DAY_STEM, YANGIN_BY_DAY_STEM,
  GWAEGANG_DAY_PILLARS, SAMJAE_BY_YEAR_BRANCH, getChartSinsal(pillars), getSamjae(yearBranch, birthYearBranch),
} from './saju-extra.js';
```

- `relationsBetween({stem,branch},{stem,branch}) → string[]` 예: `['천간합 갑·기 → 토', '지지육합 자·축 → 토', '지지충 자·오']`
- 대표 신살 8종: 도화·역마·화개·천을귀인·문창귀인·양인·괴강·삼재 (`SINSAL_8`, 원국 조회 `getChartSinsal`은 앞 7종, 삼재는 세운에서 `getSamjae`)
- 표 버전: `EXTRA_VERSION = 'saju-extra@1'`

### 2-3. `saju-luck.js`

```js
import { luck, compat, yearLuck, monthLucks, weekOneLine, COMPAT_MODES, COMPAT_WEIGHTS } from './saju-luck.js';

luck(output: SajuOutput, opts?: { year?: number, month?: number, gender?: 'male'|'female' }): LuckCycleOutput | null
  // 성별(input.gender 또는 opts.gender)이 없으면 null (09: gender 필수)
  // opts.year 기본 = 오늘(KST) 연도, baseYear ±5년 세운(11개), baseYear 절기월 12개월, week 한 줄
yearLuck(output, year, daYunPillar?): YearLuck            // 세운 1개 연도(입춘 경계)
monthLucks(output, sajuYear, daYunPillar?): MonthLuck[12] // 절기월 12개월(입춘~다음 입춘 전)
weekOneLine(output, date?): { oneLine, note, month, monthLabel, badges:[ '주간은 전통 사주 단위가 아니에요' ] }
compat(a: SajuInput|SajuOutput, b: SajuInput|SajuOutput, mode?: 'romance'|'friend'|'work'): CompatOutput
  // mode 기본 'romance'. SajuInput을 주면 내부에서 compute, SajuOutput이면 그대로 사용. 저장 없음(순수 함수)
```

### 2-4. `saju-menus.js`

```js
import { menu, MENUS, MENU_IDS, resolveMenuId, lintMenuResult, lintText, FORBIDDEN_PATTERNS,
         saveRecord, listRecords, reopenRecord, removeRecord, RECORDS_KEY, luckyNumbers, tenGodGroups,
         DISCLAIMERS, MAX_SENTENCE_LEN, MENU_SCHEMA, MENU_RESULT_SCHEMA_VERSION, FACE_QUESTIONS } from './saju-menus.js';

menu(id: MenuId, ctx: {
  me?: SajuInput | SajuOutput,   // ⑫ archive 외 필수
  other?: SajuInput | SajuOutput,// ⑤ compat 필수(상대 — 저장 안 함)
  date?: Date | 'YYYY-MM-DD' | {year,month,day}, // 기본 오늘(KST)
  mode?: 'romance'|'friend'|'work',              // ⑤ compat
  year?: number, month?: number,                 // ③⑥⑩ 등 기준 연·월
  storage?: { getItem, setItem, removeItem },    // ⑫ 기본 globalThis.localStorage
  save?: boolean,                                // ⑫ true면 me를 기록에 저장 후 목록 반환
  note?: string,                                 // ⑫ 기록 메모(40자)
}): MenuResult
```

- `MENUS` (12개, 순번·id·이름·구현 상도):

| # | id | 메뉴 | 구현 상도 |
|---|---|---|---|
| 1 | `today` | 오늘의 사주 | 계산 구현 (오늘 일진 + 내 일간 기준 십신 + 절기월 + 시간대 리듬 3줄) |
| 2 | `chart` | 내 사주(만세력) | **완전 구현** (원국표 시·일·월·년, 십신·지장간·십이운성, 오행 바, 공망, 대표 신살, 대운 요약) |
| 3 | `newyear` | 2027 신년운세 | 세운 계산까지 (정미년 세운·월운 4개월·삼재·입춘 안내) |
| 4 | `tojeong` | 토정비결 | 뼈대 (폼·자리·한 줄 요약 틀, 괘 표는 후속) |
| 5 | `compat` | 궁합 | 계산 구현 (5축 점수·가중치·근거·요약·제안) |
| 6 | `luck` | 대운·세운 | **완전 구현** (대운 8기둥 + 세운 ±5년 + 월운 12개월 + 주간 한 줄) |
| 7 | `salpuri` | 살풀이 | 뼈대 (원국 신살 7종 + 세운 삼재 요약, 본 풀이 후속) |
| 8 | `taegil` | 이사·개업 택일 | 뼈대 (앞으로 3주 안 후보일 3곳 계산) |
| 9 | `luckyNumber` | 행운의 번호 | 계산 구현 (생년월일·일주 기반 고정 번호 6+1+한 자리 3) |
| 10 | `career` | 직업·취업운 | 뼈대 (십신 묶음 배열 요약, 본 풀이 후속) |
| 11 | `face` | 관상 | 뼈대 (5문답, 사진·답변 미저장) |
| 12 | `archive` | 내 사주 기록 | 구현 (localStorage 목록·재열기·삭제, 궁합 상대 미저장) |

- 별칭: `number`/`lucky`→`luckyNumber`, `record`/`records`/`history`→`archive`, `job`/`work`→`career`, `move`→`taegil`, `sinsal`→`salpuri`, `manse`→`chart`, `newYear`/`new-year`→`newyear`, 숫자 1~12 허용.
- ⑫ 기록 함수:

```js
saveRecord(input: SajuInput|SajuOutput, { storage?, note? }): Record|null
listRecords({ storage? }): Record[]            // 최신순, 최대 20개
reopenRecord(id, { storage? }): SajuInput|null // 저장된 입력을 그대로 돌려줌 → compute()에 넣어 재열기
removeRecord(id, { storage? }): boolean
RECORDS_KEY = 'hanbam.saju.records.v1'
```

---

## 3. 입출력 스키마

### 3-1. `SajuInput`

```ts
interface SajuInput {
  calendar: 'solar' | 'lunar';      // 기본 'solar'
  isLeapMonth?: boolean;            // lunar일 때만. 양력에 true를 보내면 오류
  year: number;                     // 1800~2100 (03 스펙. manseryeok 양력은 2300까지 허용하나 엔진에서 2100으로 제한)
  month: number;                    // 1~12
  day: number;                      // 양력 1~31(실제 달력) / 음력 1~30(실제 월 일수)
  timeUnknown?: boolean;            // true면 시주 null(삼주 6글자). hour 없이 보내도 됨
  hour?: number;                    // 0~23 (timeUnknown 아니면 필수)
  minute?: number;                  // 0~59 (기본 0)
  gender?: 'male' | 'female';       // 대운 방향·시작 나이. 없어도 명식은 계산, luckPillars=null
  regionLongitude?: number;         // 기본 127.5 (서울 126.978, 군산 126.716, 부산 129.075)
  useTrueSolarTime?: boolean;       // 기본 true (03 스펙. manseryeok 기본은 OFF이므로 엔진이 옵션을 넘김)
  useHistoricalDst?: boolean;       // 기본 true (서머타임·UTC+8:30 자동 반영)
  dayBoundary?: 'midnight' | 'jasi' | 'splitJasi'; // 기본 'midnight'
}
```

- 진태양시 옵션 전달 규칙(중요):
  - `useTrueSolarTime:true` → `{longitude: regionLongitude, applyEquationOfTime:true, applyHistoricalDst: useHistoricalDst}`
  - `useTrueSolarTime:false, useHistoricalDst:true` → `{longitude:135, applyEquationOfTime:false, applyHistoricalDst:true}` (표준시·서머타임만 KST 기준으로 환산)
  - 둘 다 false → `trueSolarTime` 미지정(입력 벽시계 그대로 = KST 가정, manseryeok 기본값)
- `timeUnknown:true`일 때는 정오(12:00)로 연·월·일주를 계산하고 시주를 버린다(일주가 바뀌지 않는 시각). 절입일이면 `nearBoundaryWarning`으로 “태어난 날이 ○○ 절입일이라 시각에 따라 연주·월주가 달라질 수 있어요.”를 낸다.

### 3-2. `SajuOutput`

```ts
interface PillarDetail {
  stem: string; branch: string;               // 한글 천간·지지 ('정', '해')
  hanja: string; kor: string;                 // '丁亥', '정해'
  element: { stem: '목'|'화'|'토'|'금'|'수', branch: ... };  // manseryeok ElementPair 그대로 (03의 단일 element를 쌍으로 확장)
  yinYang: { stem: '양'|'음', branch: '양'|'음' };
  tenGodStem: string; tenGodBranch: string;   // 일간 기준. 일주 천간은 '일간'
  hiddenStems: Array<{ stem, hanja, role:'초기'|'중기'|'정기', days:number, ratio:number, tenGod:string }>;
  twelveStage: string;                        // 십이운성 (일간 기준, 음양순역)
}
interface SajuOutput {
  pillars: { year: PillarDetail; month: PillarDetail; day: PillarDetail; hour: PillarDetail | null };
  elements: {
    wood, fire, earth, metal, water: number;  // 원국 글자 수(4기둥 8글자 / 시각 모름 6글자)
    total: number;                            // 8 또는 6
    dominant: Element[];                      // 과다 기준: 8글자 ≥3개, 6글자 ≥2개 (최대값인 오행)
    lacking: Element[];                       // 0개 오행
    ratio: { wood, fire, earth, metal, water: number }; // % (소수 1자리)
  };
  voidBranches: [string, string];             // 공망 2글자 (한글)
  luckPillars: null | {
    direction: 'forward' | 'backward';
    startAge: number;                         // manseryeok 반올림 대운수(전통 '7세' 표기)
    startAgeYears: number; startAgeMonths: number; startAgeDays: number; // 3일=1년·1일=4개월 환산
    items: Array<{ age, kor, hanja, stem, branch }>; // manseryeok 기본 10개
  };
  meta: {
    engine: 'manseryeok@2.0'; extraTables: 'saju-extra@1'; schemaVersion: 'saju-1';
    solarDate: 'YYYY-MM-DD'; lunarDate: 'YYYY-MM-DD' | null; lunarIsLeapMonth: boolean;
    appliedTimezoneNote: string | null;      // 예: '1988년 서머타임 자동 보정(벽시계 07:30 → KST 기준 06:30)'
    nearBoundaryWarning: string | null;      // 입춘·절입·시진 경계 ±30분 이내 안내
    apparentTime: 'HH:MM' | null;            // 진태양시(또는 KST 보정 후) 기준 시각. 시각 모름이면 null
    apparentBasis: string;                   // '진태양시(경도 126.978°, 균시차 +3.7분)' 등
    input: NormalizedInput;                  // 기본값이 채워진 입력 (메뉴 어댑터가 재계산 없이 사용)
    convention: {
      dayBoundary, trueSolarTime, historicalDst, longitude,
      yearBoundary: 'ipchun', monthBoundary: 'jeolgi',
      rules: { dominantElement, hiddenStems, twelveStage, relations, sinsal } // 학파 기준 설명 객체
    };
    computedAt: string;                      // ISO 8601 KST (+09:00) — 유일한 비결정적 필드
  };
}
```

- 결정성: 같은 입력 → 같은 출력. 단 `meta.computedAt`은 실행 시각이다(검증 테스트는 computedAt을 제외하고 deep-equal 비교).
- `meta.lunarDate`는 음력 날짜만 `YYYY-MM-DD`로, 윤달이면 `lunarIsLeapMonth:true`로 표기한다.

### 3-3. `LuckCycleOutput` (09 확장 + 월운 앞당김)

```ts
interface LuckPillar {
  index: number;                 // 1부터
  startAge: number;              // 만 나이 기준 대운 시작 연령 (대운 시작일의 만 나이 = startAgeYears + 10*(index-1))
  startDate: string; endDate: string;   // YYYY-MM-DD (다음 대운 시작 전날)
  stem, branch, hanja, kor: string;
  tenGod: string;                // 일간 기준
  twelveStage: string;           // 십이운성
  relationToDay: string[];       // 일주와의 합·충·형·파·해
}
interface YearLuck {
  year: number; stem, branch, hanja, kor: string;
  tenGod: string;
  relationToDay: string[];       // 원국 일주 대비
  relationToDaYun: string[];     // 그 해(7월 1일)에 들어 있는 대운 기둥 대비
  twelveStage: string;
  yearlyGanjiNote: string;       // '2027년 입춘(2027-02-04 10:46 KST)부터 이 해의 간지가 시작돼요.'
  samjae?: { id:'samjae', name:'삼재', hanja:'三災', stage:'초삼재'|'중삼재'|'말삼재', index, trio }
}
interface MonthLuck {            // 절기월 기준 12개월
  month: number;                 // 1~12 = 절기월 순번 (1=인월(입춘~경칩) … 12=축월(소한~입춘 전일))
  monthLabel: string;            // '인월' … '축월'
  startTerm: string;             // 그 달을 시작하는 절기 ('입춘','경칩',…,'소한')
  startDate: string; endDate: string;  // YYYY-MM-DD (절입일 ~ 다음 절입 전날)
  startAt: string;               // 'YYYY-MM-DD HH:MM' (절입 절대 순간, KST)
  stem, branch, hanja, kor: string;
  tenGod: string;
  relationToDay: string[];
  relationToDaYun: string[];
  twelveStage: string;
  oneLine: string;               // 해요체 1~2문장, ≤80자
}
interface LuckCycleOutput {
  direction: 'forward' | 'backward';
  directionBasis: string;        // '년간 경(양)·남성 → 순행'
  startAgeYears, startAgeMonths, startAgeDays: number;
  startDate: string;             // 생일 + startAgeYears/월/일 (만 나이 시작일)
  precision: 'precise' | 'day';  // 시각 미상이면 'day' (소수 연령 버림)
  pillars: LuckPillar[];         // 8개 (약 80년)
  baseYear, baseMonth: number;
  currentDaYunIndex: number | null; // baseYear 7월 1일 기준 대운
  years: YearLuck[];             // baseYear -5 ~ +5 (11개)
  months: MonthLuck[];           // baseYear 절기월 12개월
  week: { oneLine, note, month, monthLabel, badges: ['주간은 전통 사주 단위가 아니에요'] };
  convention: { dayBoundary, trueSolarTime, historicalDst, yearBoundary:'ipchun', monthBoundary:'jeolgi',
                startAgeRule, directionRule, monthNote, weekNote, rules };
  meta: { engine, extraTables, schemaVersion:'luck-1', convention, computedAt };
}
```

- 대운 방향: 양남·음녀 순행, 음남·양녀 역행(09 §1-2). 대운수: 다음/이전 절(節)까지 일수 × 3일=1년, 1일=4개월. 값은 manseryeok `startYears/startMonths/startDays`를 그대로 쓴다.
- 대운 기둥은 월주에서 순행/역행으로 1칸씩 전개(첫 대운 = 월주 ±1).
- 월운은 `MONTH_START_TERM = [입춘(2), 경칩(4), …, 대설(22), 소한(0)]`으로 시작 절입을 잡고, 월간은 오호둔(`yearStem % 5` 기준)으로 뽑는다.

### 3-4. `CompatOutput`

```ts
interface CompatibilityAxis {
  axis: 'ilgan' | 'ilji' | 'element' | 'tenGod' | 'yearBranch';
  label: string;      // '일간의 결', '일지의 결', '오행 보완', '십신의 결', '띠(년지)의 결'
  score: number;      // 0~100 정수
  weight: number;     // romance 30/30/20/10/10 · friend 20/20/35/15/10 · work 25/20/20/25/10
  reason: string;     // 해요체 1문장, ≤80자
}
interface CompatOutput {
  total: number;      // 0~100 정수 (가중 평균 반올림)
  axes: CompatibilityAxis[];   // 항상 5개, 배열 순서 ilgan·ilji·element·tenGod·yearBranch
  summary: string;    // 2문장, 각 ≤80자
  advice: string;     // '작은 제안' 1문장
  convention: { schemaVersion:'compat-1', mode, solver:'manseryeok@2.0 + saju-extra@1', weights, direction, rule, tone };
  meta: { engine, extraTables, schemaVersion:'compat-1', convention, computedAt };
}
```

- 점수 규칙 요약(코드와 동일):
  - `ilgan`: 같은 천간 100 · 같은 오행 다른 음양 85 · 상생(어느 방향이든) 88 · 상극 62 · 그 외 72
  - `ilji`/`yearBranch`: 같은 지지 100 · 육합 95 · 반합/가합 88 · 무관 72 · 형 58 · 파/해 55 · 충 45 (여러 관계면 가장 낮은 점수)
  - `element`: 서로 비어 있는 오행(0개)을 상대가 채워 주는 비율 → `50 + 50 × 평균 채움률` (둘 다 5행 고루면 100)
  - `tenGod`: B 일간이 A 일간 기준 어떤 십신인가 → 비견 100 · 정인 88 · 식신 90 · 정재 86 · 정관/편재 82 · 겁재 80 · 상관 78 · 편인 75 · 편관 68
  - **같은 명식(자기 자신)은 예외 규칙으로 다섯 축 모두 100** (T13). `convention.rule`에 명시.
- 십신 배열 축은 A(본인) 일간 기준이므로 비대칭이다(`convention.direction`).

### 3-5. `MenuResult` (메뉴 12개 공통, 16 출력 계약)

```ts
interface MenuResult {
  menu: MenuId;                 // 'today' | 'chart' | 'newyear' | 'tojeong' | 'compat' | 'luck'
                                // | 'salpuri' | 'taegil' | 'luckyNumber' | 'career' | 'face' | 'archive'
  summary3: [string, string, string]; // 정확히 3줄 · 각 ≤80자 · 해요체
  blocks: Block[];              // {type:'pillars'|'bars'|'timeline'|'text'|'list', title, ...}
  next: { menu: MenuId, label: string };  // '다음에 볼 것' 1개 (실제 존재하는 메뉴 id)
  badges: string[];             // 진태양시/자시 기준/절기 기준 KASI 정본 + 메뉴별 배지
  disclaimers: [string, string];// 재미·참고용 + 의료/법률/투자 비대신 + 서버 미전송
  meta: {
    engine: 'manseryeok@2.0'; extraTables: 'saju-extra@1';
    schemaVersion: '1.0';       // 16 출력 계약 값
    engineSchema: 'saju-1';     // 엔진 스키마(saju-1)
    convention: { dayBoundary, trueSolarTime, historicalDst, yearBoundary:'ipchun', monthBoundary:'jeolgi', rules? };
    computedAt: string;
    // 메뉴별: date/sajuYear/targetYear/mode/skeleton/recordCount/numbers 등
  };
}
```

블록 모양:

- `pillars`: `{ type:'pillars', title, items:[{ position:'hour'|'day'|'month'|'year', label:'시주'…, stem, branch, hanja, kor, tenGodStem, tenGodBranch, element, yinYang, twelveStage, hiddenStems }], note? }` — 표시 순서는 전통식 **시·일·월·년**. 시각 모름이면 3개 + 안내 note.
- `bars`: `{ type:'bars', title, total, items:[{ key, label, hanja?, count?, score?, weight?, ratio? }] }` — 오행 바(5), 궁합 5축, 십신 묶음(5)
- `timeline`: `{ type:'timeline', title, items:[{ label, text, sub?, note?, highlight? }] }` — 대운 8, 세운 11, 월운 12, 시간대 리듬 3
- `text`: `{ type:'text', title, lines:[string] }`
- `list`: `{ type:'list', title, items:[{ label, text, id? }] }`

---

## 4. 실패 시 한국어 오류

모든 오류는 `RangeError`(또는 잘못된 타입에 한해 `RangeError`로 통일)이며 메시지는 한국어다. 조용히 보정하지 않는다.

| 상황 | 메시지(예) |
|---|---|
| 입력이 객체가 아님 | `출생 정보를 객체로 입력해 주세요. (예: ...)` |
| calendar 값 오류 | `달력 구분(calendar)은 'solar'(양력) 또는 'lunar'(음력)여야 해요.` |
| 연도 범위 밖/비정수 | `출생 연도(year)는 1800~2100년 사이의 정수여야 해요: 1700` |
| 월 범위 | `출생 월(month)은 1~12 사이의 정수여야 해요: 13` |
| 양력 없는 날짜(평년 2/29 등) | `2023년 2월 29일은 달력에 없는 날짜예요.` |
| 없는 윤달 | `2024년에는 윤2월이 없어요. 평달 2월로 다시 선택해 주세요.` |
| 음력 없는 일자 | `음력 2024년 1월에는 30일이 없어요.` |
| 양력에 isLeapMonth:true | `윤달(isLeapMonth)은 음력(calendar: "lunar")에서만 사용할 수 있어요.` |
| 시각 없음(timeUnknown 아님) | `태어난 시각(시)을 입력하거나, 시각을 모르면 timeUnknown: true를 함께 보내 주세요.` |
| 시·분 범위 | `시(hour)는 0~23 사이의 정수여야 해요: 25` / `분(minute)은 0~59 사이의 정수여야 해요: 60` |
| 성별 값 | `성별(gender)은 'male' 또는 'female'이어야 해요.` |
| 경도 범위 | `출생지 경도(regionLongitude)는 -180~180 사이의 숫자여야 해요: ...` |
| dayBoundary 값 | `일 경계(dayBoundary)는 'midnight', 'jasi', 'splitJasi' 중 하나여야 해요.` |
| `luck()` 기준 연도 | `기준 연도(year)는 1805~2095년 사이여야 해요.` (세운 ±5년 범위 보호) |
| `yearLuck()` 연도 | `세운 연도(year)는 1800~2100년 사이여야 해요.` |
| `monthLucks()` 연도 | `월운 연도는 1800~2099년 사이여야 해요.` |
| 궁합 상대 없음 | `궁합을 보려면 상대의 출생 정보(ctx.other)가 필요해요.` |
| 궁합 mode 오류 | `궁합 모드(mode)는 'romance', 'friend', 'work' 중 하나여야 해요.` |
| 없는 메뉴 id | `없는 메뉴예요: not-a-menu. 사용할 수 있는 메뉴는 today, chart, ... 예요.` |
| 메뉴에 me 없음 | `내 사주 정보(ctx.me)가 필요해요. 먼저 생년월일을 입력해 주세요.` |
| 기준 날짜 형식 오류 | `기준 날짜(date)는 YYYY-MM-DD 형식이어야 해요.` |

- 성별이 없을 때 `luck()`은 오류가 아니라 `null`을 돌려준다(09: “없으면 null”). `menu('luck')`은 대운 자리만 비워 두고 세운·월운·주간은 정상 반환하며 배지에 `대운은 성별 정보 필요`를 붙인다.
- localStorage가 없는 환경(Node 등)에서 `saveRecord`는 저장하지 않고 기록 객체만 돌려주며, `menu('archive')`는 빈 목록 안내를 반환한다. `ctx.storage`로 테스트용 저장소를 주입할 수 있다.

---

## 5. `convention` 설명 (학파 차이를 투명하게)

모든 출력에는 `engine`, `extraTables`, `schemaVersion`, `convention`이 붙는다. `convention`의 각 규칙은 `{ id, label, basis, note }` 객체로 `meta.convention.rules`에 실리며, 요약 문자열은 `saju-extra.js`의 `EXTRA_CONVENTIONS`에 있다.

| 항목 | 기준 (`basis`) | 학파 차이 메모 |
|---|---|---|
| `dayBoundary` | 기본 `'midnight'` (03 스펙) | `'jasi'`(자시 23시부터 다음날), `'splitJasi'`(일주는 당일·시주 천간만 다음날) 선택 가능. 배지는 선택값에서 생성 |
| `trueSolarTime` | 기본 ON, 경도 기본 127.5° | `(경도−135°)×4분 + 균시차(±16분)`. OFF면 KST 벽시계 기준 |
| `historicalDst` | 기본 ON (IANA Asia/Seoul 표 기준) | 1908~1911·1954~1961 UTC+8:30, 1948~51·1955~60·1987~88 서머타임 |
| `yearBoundary` | `'ipchun'` (입춘 절입 순간, KASI 정본) | 절대 순간 판정이라 경도 보정의 영향을 받지 않음 |
| `monthBoundary` | `'jeolgi'` (절기 節 경계) | 12절기월: 인월(입춘)~축월(소한) |
| `hiddenStems` | 인원사령분야 30일 배분(초기·중기·정기) | 자·묘·오·유는 2간, 나머지는 3간. 음양 지장간만 쓰는 간소화 유파는 결과가 다름 |
| `twelveStage` | 음양순역(봉법) — 양간 순행·음간 역행, 장생 위치: 갑해·을오·병/무인·정/기유·경사·신자·임신·계묘 | 일률 순행 유파도 있음 |
| `relations` | 천간 합·충, 지지 육합·삼합·충·형·파·해 표준표 | 두 지지 삼합은 반합/가합, 자형(진·오·유·해)은 같은 지지 겹침 |
| `sinsal` | 도화·역마·화개(년지·일지 삼합), 천을·문창(일간), 양인(양간만), 괴강(경진·경술·임진·임술), 삼재(년지·세운) | 음간 양인·확장 괴강·삼재 적용 범위는 유파 차이 |
| `dominantElement` | 8글자 ≥3개, 6글자 ≥2개인 최대 오행 | 표시 기준일 뿐 길흉 단정 아님 |
| `tenGodEasy` | 십신 쉬운 이름 병기(예: 비견=밀고 나가는 힘) | 04 문체 기준 |
| `startAgeRule` | 3일=1년, 1일=4개월, 1시간=5일 (manseryeok startYears/Months/Days) | 절상·절하 유파에 따라 1 차이 가능. 시각 미상은 `precision:'day'`, 소수 연령 버림 |
| `directionRule` | 양남·음녀 순행, 음남·양녀 역행 | 09 §1-2 |
| `weekNote` | 주간은 전통 사주 단위 아님 | 절기월 흐름을 한 줄로 요약한 참고 문구. 배지로 명시 |

---

## 6. 문구 품질 규칙과 자동 검수

- `saju-menus.js`의 `FORBIDDEN_PATTERNS`(50종) — 04 §3의 하드 블록을 정규식으로 구현: 공포·저주·단정, 의료·법률·투자 조언, 점신 고유 명칭/카피, `무조건·반드시·100%·대흉·구설수·이별수` 등 치환 대상.
- `lintMenuResult(result)` / `lintText(value)` → `[{ path, kind:'forbidden'|'too_long'|'tone', detail, text }]`
  - `forbidden`: 금지 패턴 일치
  - `too_long`: 문장(공백 포함, `. ! ?` 또는 줄바꿈으로 분리)이 **80자 초과**
  - `tone`: 길이 12자 이상 + 한글 포함 + 문장부호로 끝나는데 해요체(`~요/~죠/~까`)가 아님
- 검증 테스트 `LINT-1`: 메뉴 12개 × 명식 3종(36개 MenuResult)에서 금지 표현 0건, 해요체 위반 0건, 최대 문장 **77자** (한도 80자), 1,413개 문장 평균 14.6자. summary3 줄 길이는 18~71자.
- `M1`: 월운 12·세운 11·주간·궁합 3모드 문구 171개 별도 검사 0건.
- 검사 대상은 `summary3`, `blocks`, `next`, `badges`, `disclaimers`이며 `meta`(내부 기준 설명)는 제외한다.

---

## 7. 검증 결과 요약 (테스트 39개 전건 PASS)

실행: Node v22.14.0에서 `node tests/verify-saju.mjs` → **39/39 PASS**.

| 구분 | 결과 | 핵심 값 |
|---|---|---|
| T1 입춘 경계 2024-02-04 17:20/17:35 | PASS | 17:20 계묘·을축 / 17:35 갑진·병인 (입춘 17:27 KST, 17:20은 7분 전·17:35는 8분 후 경고) |
| T2 1997 설날 | PASS | 음력 1997-01-01 → 양력 1997-02-08, 정축 임인 신사 갑오 |
| T3 1988 서머타임 07:30 | PASS | 보정 전 갑진시(07:30) → 보정 후 계묘시(06:30) |
| T4 1957 UTC+8:30+서머타임 | PASS | 1957-06-15 07:30 → 진태양시 06:29 을묘시(묘시). 03-15 07:00→KST 07:30 vs 06-15 07:00→KST 06:30(서머타임 60분) |
| T5 야자시 3관법 2024-03-10 23:30 | PASS | midnight 계유일 임자시 / jasi 갑술일 갑자시 / splitJasi 계유일 갑자시 (KST 벽시계 기준, §8-4 참고) |
| T6 진태양시 1990-05-15 07:05 서울 | PASS | 06:36 → 기묘시(묘시) / OFF 경진시(진시) |
| T7 시각 모름 1990-05-15 | PASS | 시주 null, 오행 합계 6글자, 비율 합 100, '시각 모름(삼주 6글자)' 배지 |
| T8 윤달·없는 날짜 | PASS | 없는 윤2월·평년 2/29·범위 밖 연도·25시·음력 1/30 모두 한국어 RangeError. 2020 윤4/1→2020-05-23 정상 |
| T9 대운 방향 4조합 | PASS | 양남 forward(년간 경(양)·남성 → 순행), 음남 backward(신(음)), 양여 backward, 음여 forward. 성별 없으면 null |
| T10 대운수 1990-05-15 06:00 서울 남 | PASS | 7년 4개월 9일 · 시작 1997-09-24 · 첫 대운 임오(만 7세) · 망종까지 22.07일 ÷3 = 7.358년 |
| T11 대운 시작일·세운 경계 | PASS | 1987-01-16(입춘 전 → 사주연도 1986=병인), 1987 입춘 후=정묘 |
| T12 세운 입춘 경계 2026-02-03 23:00 / 02-04 00:10 | PASS | 둘 다 을사·기축(2026 입춘 05:02 전) / 02-04 06:00 병오·경인 |
| T13 궁합 자기 자신 | PASS | romance/friend/work 모두 total 100, 5축 100, 가중치 합 100 |
| T14 궁합 시각 미상 두 사람 | PASS | 오류 0, total 84(romance), 축 85/95/75/80/72 |
| M0 월운 12개월 계약 2027 | PASS | 임인~계축 12개, 인월 2027-02-04, 축월 종료 2028-02-03, 세운 11개(2022~2032), 대운 8, 주간 비전통 배지 |
| M1 운·궁합 문구 lint | PASS | 171문장 0건 |
| 메뉴 12개 스모크(MENU-01~12) | PASS | 12/12 MenuResult 계약 충족 (summary3 3줄·80자 이하, 블록, next, badges, disclaimers 2줄, meta) |
| SMOKE-impl 구현 상도 | PASS | chart 원국 4기둥·오행 5·공망 / luck 대운 8·세운 11·월운 12·주간 / newyear 정미 / compat 5축 / luckyNumber 고정 / archive 저장·재열기·삭제·상대 미저장 / 뼈대 5개 |
| LINT-1~3 | PASS | MenuResult 36건 · 최대 77자 · 금지 표현 0 · 점신 명칭·상술 0 · 필터가 규격 위반 예시를 실제 차단 |
| SEC-1~3 | PASS | js 5파일 네트워크 API 13종 0건·외부 URL 0건 / localStorage는 saju-menus.js만 / 의존성 manseryeok@2.0.0 단일·lunar-javascript 0 |
| PKG-1 | PASS | 벤더 ESM(82,666B) = npm manseryeok@2.0.0 결과 동일 |
| SCHEMA-1~2 | PASS | SajuOutput 필수 키·확장 meta / compute·luck·compat 결정성(computedAt 제외) / 표 무결성 |
| SAMPLE | PASS | 아래 §10 |

---

## 8. 문서 간 기준 차이와 보정 사항

구현하면서 네 규격 문서(16·03·09·04)와 실제 패키지 사이에서 갈린 지점과 결정이다.

1. **`dayBoundary` 기본값 `midnight`(03) vs 배지 예시 `조자시`(16)**
   - 03 §1·§2의 기본값 `'midnight'`을 따랐다. 16의 `'진태양시 · 조자시 · KASI 정본'`은 배지 예시 문구일 뿐이라, 배지를 고정 문구로 박지 않고 **실제 선택값에서 생성**하도록 했다.
   - `midnight` → `자정 경계`, `jasi` → `자시 경계(23시)`, `splitJasi` → `야자시·조자시 분리`. 기본값에서 '조자시' 배지는 나오지 않는다(사용자가 `splitJasi`를 고르면 나온다). 이 방향은 2026-12-30 야야 회신으로 합의된 내용이다.

2. **`yhj1024/manseryeok` v2.0 → 실제 npm 패키지 `manseryeok@2.0.0`**
   - npm 패키지명은 스코프 없는 `manseryeok`, `yhj1024`는 GitHub 소유자다. `2.0.0`이 최신(2026-06-11).
   - dist는 **CommonJS 단일**(`main: dist/index.js`, `module`/`exports.import` 없음)이라 브라우저 ESM 직접 import가 불가능하다. 그래서 `scripts/build-vendor.mjs`로 npm dist를 수정 없이 감싼 ESM 번들(`js/vendor/manseryeok-2.0.0.esm.js`, 82,666B / gzip 25.9KB)을 만들어 썼다. 원본 dist는 약 79KB.
   - `package.json`에 `"manseryeok": "2.0.0"`을 고정하고 `npm install`로 설치했다(lock에는 manseryeok 단일).

3. **`lunar-javascript` 미사용**
   - `manseryeok`의 `devDependencies`에만 있고 런타임 의존성 0. `saju/package.json`·lock·dist 코드 어디에도 런타임 사용이 없다.
   - 단, manseryeok `dist/astro/solar-terms-data.js` 주석에는 임베드 절기 보정표(1800~2300)를 개발 시점에 6tail 천문 계산값에서 추출해 KASI와 분 단위 검증했다고 적혀 있고, `dist/calendar/lunar-data.js` 주석에는 KASI 미제공 2050~2100만 6tail 천문 기준이라고 적혀 있다. 둘 다 정적 데이터이며 우리 코드는 manseryeok 공개 API만 호출한다. 이 사실을 투명하게 남긴다.

4. **T5 야자시 벡터와 진태양시 기본값의 충돌**
   - 03 T5의 기대값(`midnight` 계유일 임자시 / `jasi` 갑술일 갑자시 / `splitJasi` 계유일 갑자시)은 **KST 벽시계 23:30**에서 나오는 값이다.
   - 우리 엔진은 03 §1대로 진태양시가 기본 ON(127.5°)이라, 23:30이 22:49로 보정되어 자시(23:00~) 관법 차이가 사라진다(`jasi`를 골라도 계유일). 그래서 T5는 `useTrueSolarTime:false`(KST 벽시계)에서 세 관법을 검증하고, 진태양시 ON에서 22:49가 되는 것도 함께 단언한다.
   - UI에서 야자시 관법을 고를 때 진태양시 ON이면 23:00~23:30대 출생이 22시대로 밀릴 수 있다는 안내가 필요하다(03의 "UI에서 투명 설명").

5. **T6 진태양시 "약 06:33" vs 실제 06:36**
   - `(126.978−135)×4 = −32.1분`만 적용하면 06:33이지만, manseryeok은 균시차(+3.7분, 5월 중순)를 함께 넣어 **06:36**을 낸다. 둘 다 묘시(05~07)라 결과는 같다. `meta.apparentTime='06:36'`, `meta.apparentBasis`에 균시차 값 표시.

6. **T3 "06:30 기준"의 조건**
   - 06:30은 `useTrueSolarTime:false, useHistoricalDst:true`일 때 정확히 나온다. 진태양시까지 켜면(서울 126.978°, EoT −3.7분) 05:54가 되지만 여전히 묘시다. T3는 두 경우 모두 검증하고 서머타임 안내 문구(`1988년 서머타임 자동 보정(벽시계 07:30 → KST 기준 06:30)`)를 확인한다.

7. **T12 "2026-02-03 23:00 vs 2026-02-04 00:10"**
   - 2026 입춘은 `2026-02-04 05:02 KST`라 두 시각 모두 입춘 전 → **둘 다 을사년·기축월**이다. 이 벡터는 “2월 4일 0시(달력 날짜 변경)로 연주가 바뀌지 않는다”를 확인하는 것이며, `2026-02-04 06:00`을 더해 병오년·경인월 전환을 확인했다. 절대 순간 경계(입춘 1분 전/순간)도 단언한다.

8. **역사 표준시·서머타임 시각: 법령 날짜 vs IANA 정확 구간**
   - 03은 `1954-03-21 ~ 1961-08-09`, `1987-05-10 ~ 10-11`, `1988-05-08 ~ 10-09`처럼 날짜로 적고, manseryeok dist는 IANA(Asia/Seoul+ROK) 규칙으로 시각까지 반영한다(예: 1954-03-21~1961-08-10, 1987-05-10 02:00~10-11 03:00, 1948-06-01~09-13, 1949-04-03~09-11 …).
   - 실제 계산·안내 문구 모두 manseryeok(IANA) 기준을 따랐고, `saju-engine.js`의 안내용 표(`STANDARD_EPOCHS`/`DST_INTERVALS`)도 같은 값으로 맞췄다.

9. **`luck()`의 gender 필수(09) vs 성별 없이 쓰는 메뉴(①③)**
   - 09 §1-1: `gender` 필수, 없으면 `luck: null`. 그대로 `luck()`은 성별이 없으면 `null`을 반환한다.
   - 세운·월운·주간은 성별과 무관하므로 `yearLuck()`, `monthLucks()`, `weekOneLine()`을 별도 공개 함수로 제공한다. `menu('luck')`은 성별이 없어도 세운 11·월운 12·주간을 보여 주고 대운 자리만 비운다(배지 `대운은 성별 정보 필요`).

10. **대운 `startAge` 정의**
    - 09 `LuckPillar.startAge: 정수 나이`와 manseryeok의 `startAge`(반올림 대운수, 예: 7)가 다르다.
    - `LuckPillar.startAge`는 **만 나이 기준**(대운 시작일의 만 나이, `startAgeYears + 10×(index−1)`)로 정의했다. 샘플(1980-03-15)은 `startAgeYears=6, startAgeMonths=10, startAgeDays=1 → 1987-01-16(만 6세)`이고, manseryeok의 전통 반올림 표기 `startAge=7`은 `SajuOutput.luckPillars.startAge`에 남아 있다. `LuckCycleOutput`에는 `startAgeYears/Months/Days/startDate`와 `precision`을 09대로 제공한다.

11. **세운 범위 “기본 10년치 vs 연도 지정 ±5년”**
    - 09 §2-1은 “기본 대운 1구간 10년치, 연도 지정 시 ±5년”인데, `luck(output, opts)`는 기준 연도를 받아 **±5년(11개)**을 돌려주도록 통일했다(엔진 공개 API `luck(output, {year})`가 연도를 받는 구조). 각 세운의 `relationToDaYun`은 그 해(7월 1일)에 들어 있는 대운 기둥과 비교한다.

12. **월운의 `month` 의미**
    - 09는 월운을 Phase 2로 두고 세부 스키마가 없고, 16/plan의 결정으로 이번에 추가했다. `month`는 달력 월(1~2월)이 아니라 **절기월 순번 1~12**(1=인월=입춘~경칩, 12=축월=소한~입춘 전일)이다. 함께 `monthLabel`('인월'), `startTerm`('입춘'), `startDate`, `endDate`, `startAt`을 제공해 UI가 달력 월과 혼동하지 않게 했다.
    - 세운과 같은 사주 연도(입춘 경계)에서 12개월을 뽑는다: 2027년이면 인월 2027-02-04 ~ 축월 종료 2028-02-03.

13. **03 `PillarDetail.element` 단일 필드 vs manseryeok ElementPair**
    - 03 스키마의 `element`·`yinYang`은 단수 필드지만 manseryeok은 천간/지지 쌍(`{stem, branch}`)으로 준다. 정보 손실이 없도록 `element:{stem,branch}`, `yinYang:{stem,branch}` 쌍으로 출력하고, `tenGodStem`·`tenGodBranch`·`hiddenStems`·`twelveStage`를 함께 넣었다.

14. **연도 범위**
    - 03: 양력 1800~2100 (manseryeok 양력은 1800~2300 허용, 음력 1800~2100). 엔진은 03을 따라 **1800~2100**으로 제한하고 범위 밖은 한국어 오류로 거절한다. `luck`은 ±5년 세운 범위 보호를 위해 기준 연도를 1805~2095로 제한한다.

15. **`meta.schemaVersion` 표기 차이(16 vs 09)**
    - 16 출력 계약: `meta.schemaVersion: '1.0'`. 09: 엔진 출력별 `'saju-1' | 'luck-1' | 'year-1' | 'compat-1'`.
    - 둘 다 남겼다: `SajuOutput.meta.schemaVersion='saju-1'`, `LuckCycleOutput.meta.schemaVersion='luck-1'`, `CompatOutput.meta.schemaVersion='compat-1'`, `MenuResult.meta.schemaVersion='1.0'` + `MenuResult.meta.engineSchema='saju-1'`.

16. **04 문장 길이 “60자 이내 권장, 최대 80자” vs plan “60~80자 이하”**
    - 하드 룰을 **80자 이하**로 두고 자동 검사한다. 실제 출력은 최대 77자, summary3는 18~71자다. 04 예시 A의 “본문 74자”처럼 여러 문장을 합친 블록 길이가 60~80자에 드는 경우가 많고, 한 문장은 20~60자 안팎으로 짧게 유지했다.

17. **궁합 자기 자신(T13)과 오행 보완 축**
    - 일반식(상대가 내 빈 오행을 채우는 비율 → 50+50×채움률)만으로는 같은 명식의 오행 축이 100이 될 수 없다. “같은 명식이면 다섯 축 모두 100” 규칙을 명시하고 `convention.rule`에 적었다.

18. **`computedAt`과 결정성**
    - 09 EngineMeta의 `computedAt`(ISO 8601 KST)을 모든 엔진 출력·MenuResult에 넣었다. 이것이 유일한 비결정적 필드이며, 결정성 테스트는 `computedAt`을 제외하고 비교한다.

---

## 9. 브라우저 사용 예시

```html
<script type="module">
  import { compute } from './js/saju-engine.js';
  import { luck, compat } from './js/saju-luck.js';
  import { menu } from './js/saju-menus.js';

  // 1) 명식은 한 번만 계산해 localStorage에 두고 12개 메뉴가 다시 읽는다
  const me = compute({
    calendar: 'solar', year: 1980, month: 3, day: 15, hour: 12, minute: 0,
    gender: 'male', regionLongitude: 126.978,
  });

  // 2) 메뉴 — 항상 같은 모양의 MenuResult
  const chart = menu('chart', { me, date: new Date() });
  const luckPage = menu('luck', { me, date: new Date(), year: 2027, month: 12 });

  // 3) 내 사주 기록(본인만 저장)
  const archive = menu('archive', { me, save: true });   // globalThis.localStorage 사용

  // 4) 궁합 — 상대 정보는 메모리에서만 쓰고 저장하지 않는다
  const other = compute({ calendar: 'solar', year: 1985, month: 8, day: 20, hour: 9, minute: 30 });
  const couple = menu('compat', { me, other, mode: 'romance' });

  // 렌더링: chart.summary3 (3줄) → chart.blocks (pillars/bars/text/list)
  console.log(chart.summary3, luckPage.blocks.length, archive.summary3, couple.summary3);
</script>
```

- 네트워크 호출 없음(SEC-1: `js/` 5개 파일에서 `fetch`·`XMLHttpRequest`·`WebSocket`·`EventSource`·`sendBeacon`·`navigator.*`·동적 import·외부 URL 0건).
- 저장은 `localStorage` 하나뿐이고 `js/saju-menus.js`에서만 `globalThis.localStorage`로 접근한다(`hanbam.saju.records.v1`, 최대 20개).
- 궁합 상대(`other`)는 어떤 출력에도 저장용으로 남지 않는다. `saveRecord`는 본인 입력만 받으며, 테스트에서 저장소에 상대 출생 정보가 없음을 확인했다.

---

## 10. 계산 예시 — 1980-03-15 12:00 남, 서울(126.978°)

입력: `{ calendar:'solar', year:1980, month:3, day:15, hour:12, minute:0, gender:'male', regionLongitude:126.978 }` (나머지 기본값: 진태양시 ON, 과거 표준시 ON, dayBoundary 'midnight')

- 양력 1980-03-15 · 음력 1980-01-29 · 진태양시 11:18 (균시차 −9.0분) · 시진 경계 18분 이내 경고
- 사주: **경신(庚申) 년 · 기묘(己卯) 월 · 정해(丁亥) 일 · 병오(丙午) 시**
  - 십신: 년 정재/정재, 월 식신/편인, 일 일간/정관, 시 겁재/비견
  - 십이운성: 년 목욕 · 월 병 · 일 태 · 시 임관
  - 지장간: 신(무·임·경) 묘(갑·을) 해(무·갑·임) 오(병·정)
- 오행: 목 1 · 화 3 · 토 1 · 금 2 · 수 1 (8글자, 과다 화, 부족 없음, 비율 목12.5 화37.5 토12.5 금25 수12.5)
- 공망: **오·미** · 대표 신살: 천을귀인(일간 정 기준, 일지 해)
- 대운: **순행**(년간 경(양)·남성 → 순행) · 대운수 **6년 10개월 1일** · 시작 **1987-01-16** · 첫 대운 **경진(庚辰)**
  - 8기둥: 경진(1987-01-16~1997-01-15) · 신사(1997~2007) · 임오(2007~2017) · 계미(2017~2027-01-15) · 갑신(2027-01-16~2037) · 을유 · 병술 · 정해
- 2027 정미년 (base 2027): 세운 **정미(丁未) 비견** · 십이운성 관대 · 일주와 `지지가합 미·해 → 목` · 현재 대운 **갑신(甲申)**(2027-01-16~) · 삼재 해당 없음(년지 신 기준 삼재 인묘진)
  - 월운 12개월(절기월): 인월 임인 정관(2027-02-04~03-05) · 묘월 계묘 편관 · 진월 갑진 정인 · 사월 을사 편인 · 오월 병오 겁재 · 미월 정미 비견 · 신월 무신 상관 · 유월 기유 식신 · 술월 경술 정재 · 해월 신해 편재 · 자월 임자 정관 · 축월 계축 편관(2028-01-06~02-03)
  - 주간 한 줄(2026-12-30 기준): `이번 주는 자월(임자)의 규율과 틀을 지키는 기운 결을 살펴보는 한 주예요.`

재현: `node -e "import('./js/saju-engine.js').then(async m => { const me = m.compute({year:1980,month:3,day:15,hour:12,minute:0,gender:'male',regionLongitude:126.978}); console.log(me); })"` 또는 `tests/verify-saju.mjs`의 `SAMPLE` 테스트 출력.
