/**
 * 한밤사주 — saju-extra@1
 * 십신 · 십이운성 · 지장간 · 형충회합 · 대표 신살 8종 순수 데이터 표
 *
 * 원칙
 *  - manseryeok@2.0(결정적 계산)이 제공하지 않는 '학파가 갈리는 해석 데이터'만 담는다.
 *  - 계산 결과가 아니라 순수 표 + 표 조회 함수만 둔다(부수효과·네트워크·저장 없음).
 *  - 학파 차이가 있는 항목은 EXTRA_CONVENTIONS에 기준을 명시하고, 조회 결과에도
 *    convention을 함께 붙일 수 있게 한다.
 *
 * 의존성: 없음. 브라우저 ESM / Node ESM 모두 그대로 동작.
 */

export const EXTRA_VERSION = 'saju-extra@1';

/** 학파 차이 기준표 — 출력의 convention에 그대로 실어 보낼 수 있는 문장 */
export const EXTRA_CONVENTIONS = Object.freeze({
  hiddenStems: {
    id: 'hiddenStems',
    label: '지장간',
    basis: '인원사령분야 30일 배분(초기·중기·정기)',
    note:
      '자·묘·오·유는 초기·정기 2간, 나머지 지지는 초기·중기·정기 3간으로 배분했어요. ' +
      '음양 지장간만 쓰는 간소화 유파는 결과가 달라질 수 있어요.',
  },
  twelveStage: {
    id: 'twelveStage',
    label: '십이운성',
    basis: '음양순역(봉법) — 양간 순행 · 음간 역행',
    note:
      '일간 기준으로 양간은 장생부터 순행, 음간은 역행으로 배치했어요. ' +
      '일률 순행하는 유파도 있어요.',
  },
  relations: {
    id: 'relations',
    label: '형충회합',
    basis: '천간 합·충, 지지 육합·삼합·충·형·파·해 표준표',
    note:
      '삼합은 두 지지가 만나면 반합으로 표기하고, 자형(진·오·유·해)은 같은 지지가 겹칠 때 적용해요.',
  },
  sinsal: {
    id: 'sinsal',
    label: '신살',
    basis: '도화·역마·화개(년지·일지 삼합 기준), 천을·문창·양인(일간 기준), 괴강(일주), 삼재(년지)',
    note:
      '양인은 양간(갑·병·무·경·임)만 보고, 괴강은 경진·경술·임진·임술 4주를 기준으로 해요. ' +
      '삼재는 원국이 아니라 해운(세운)에만 적용해요.',
  },
  dominantElement: {
    id: 'dominantElement',
    label: '과다 오행',
    basis: '8글자는 3개 이상, 시주 미상 6글자는 2개 이상',
    note: '과다 오행은 표시 기준일 뿐 길흉을 단정하지 않아요.',
  },
  tenGodEasy: {
    id: 'tenGodEasy',
    label: '십신 쉬운 이름',
    basis: '한밤사주 문체용 표현',
    note: '십신을 쉬운 한국어로 먼저 쓰고 괄호에 십신을 병기해요.',
  },
});

// ───────────────────────────── 기본 상수 ─────────────────────────────

export const STEMS = Object.freeze(['갑', '을', '병', '정', '무', '기', '경', '신', '임', '계']);
export const BRANCHES = Object.freeze(['자', '축', '인', '묘', '진', '사', '오', '미', '신', '유', '술', '해']);
export const STEMS_HANJA = Object.freeze(['甲', '乙', '丙', '丁', '戊', '己', '庚', '辛', '壬', '癸']);
export const BRANCHES_HANJA = Object.freeze(['子', '丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥']);

export const ELEMENTS = Object.freeze(['목', '화', '토', '금', '수']);
/** 오행 → elements 객체 키 */
export const ELEMENT_KEY = Object.freeze({ 목: 'wood', 화: 'fire', 토: 'earth', 금: 'metal', 수: 'water' });
export const KEY_ELEMENT = Object.freeze({ wood: '목', fire: '화', earth: '토', metal: '금', water: '수' });

export const ELEMENT_INFO = Object.freeze({
  목: { hanja: '木', key: 'wood', label: '나무', season: '봄', trait: '뻗어 나가며 자라는 기운' },
  화: { hanja: '火', key: 'fire', label: '불', season: '여름', trait: '밝게 피어오르며 퍼지는 기운' },
  토: { hanja: '土', key: 'earth', label: '흙', season: '환절기', trait: '가운데를 잡으며 품어 주는 기운' },
  금: { hanja: '金', key: 'metal', label: '쇠', season: '가을', trait: '단단하게 맺으며 거두는 기운' },
  수: { hanja: '水', key: 'water', label: '물', season: '겨울', trait: '깊이 흐르며 가라앉는 기운' },
});

export const ELEMENT_GENERATES = Object.freeze({ 목: '화', 화: '토', 토: '금', 금: '수', 수: '목' });
export const ELEMENT_CONTROLS = Object.freeze({ 목: '토', 토: '수', 수: '화', 화: '금', 금: '목' });

export function stemHanja(stem) {
  const i = STEMS.indexOf(stem);
  return i < 0 ? '' : STEMS_HANJA[i];
}
export function branchHanja(branch) {
  const i = BRANCHES.indexOf(branch);
  return i < 0 ? '' : BRANCHES_HANJA[i];
}
export function pillarHanja(stem, branch) {
  return `${stemHanja(stem)}${branchHanja(branch)}`;
}

// ───────────────────────────── 십신 ─────────────────────────────

export const TEN_GODS = Object.freeze([
  '비견', '겁재', '식신', '상관', '편재', '정재', '편관', '정관', '편인', '정인',
]);

/**
 * 십신 메타 — 쉬운 이름(easy)을 먼저 쓰고 괄호에 십신을 병기하는 문체용.
 * group: 비겁·식상·재성·관성·인성
 */
export const TEN_GOD_INFO = Object.freeze({
  비견: { hanja: '比肩', group: '비겁', easy: '밀고 나가는 힘', mood: '스스로 서는 결' },
  겁재: { hanja: '劫財', group: '비겁', easy: '함께 겨루며 커지는 힘', mood: '경쟁을 통해 커지는 결' },
  식신: { hanja: '食神', group: '식상', easy: '재능을 차분히 풀어내는 기운', mood: '꾸준히 만들어 내는 결' },
  상관: { hanja: '傷官', group: '식상', easy: '표현이 밖으로 뻗는 기운', mood: '드러내고 알리는 결' },
  편재: { hanja: '偏財', group: '재성', easy: '넓게 움직이며 만나는 재물의 결', mood: '활동 반경이 넓어지는 결' },
  정재: { hanja: '正財', group: '재성', easy: '차곡차곡 모으는 재물의 결', mood: '기준을 지키며 쌓는 결' },
  편관: { hanja: '偏官', group: '관성', easy: '단단하게 나를 다듬는 기운', mood: '속도를 내며 단련하는 결' },
  정관: { hanja: '正官', group: '관성', easy: '규율과 틀을 지키는 기운', mood: '반듯하게 자리 잡는 결' },
  편인: { hanja: '偏印', group: '인성', easy: '생각이 모이는 기운', mood: '안으로 파고드는 결' },
  정인: { hanja: '正印', group: '인성', easy: '나를 채워 주는 배움의 기운', mood: '받아들이고 품는 결' },
});

// ───────────────────────────── 지장간 ─────────────────────────────

/**
 * 지장간 — 인원사령분야 30일 배분.
 * role: '초기' | '중기' | '정기'
 */
export const HIDDEN_STEMS = Object.freeze({
  자: [{ stem: '임', role: '초기', days: 10 }, { stem: '계', role: '정기', days: 20 }],
  축: [{ stem: '계', role: '초기', days: 9 }, { stem: '신', role: '중기', days: 3 }, { stem: '기', role: '정기', days: 18 }],
  인: [{ stem: '무', role: '초기', days: 7 }, { stem: '병', role: '중기', days: 7 }, { stem: '갑', role: '정기', days: 16 }],
  묘: [{ stem: '갑', role: '초기', days: 10 }, { stem: '을', role: '정기', days: 20 }],
  진: [{ stem: '을', role: '초기', days: 9 }, { stem: '계', role: '중기', days: 3 }, { stem: '무', role: '정기', days: 18 }],
  사: [{ stem: '무', role: '초기', days: 7 }, { stem: '경', role: '중기', days: 7 }, { stem: '병', role: '정기', days: 16 }],
  오: [{ stem: '병', role: '초기', days: 10 }, { stem: '정', role: '정기', days: 20 }],
  미: [{ stem: '정', role: '초기', days: 9 }, { stem: '을', role: '중기', days: 3 }, { stem: '기', role: '정기', days: 18 }],
  신: [{ stem: '무', role: '초기', days: 7 }, { stem: '임', role: '중기', days: 7 }, { stem: '경', role: '정기', days: 16 }],
  유: [{ stem: '경', role: '초기', days: 10 }, { stem: '신', role: '정기', days: 20 }],
  술: [{ stem: '신', role: '초기', days: 9 }, { stem: '정', role: '중기', days: 3 }, { stem: '무', role: '정기', days: 18 }],
  해: [{ stem: '무', role: '초기', days: 7 }, { stem: '갑', role: '중기', days: 7 }, { stem: '임', role: '정기', days: 16 }],
});

/** 지지의 지장간 목록(비율 포함) — 표를 복사해 돌려준다. */
export function hiddenStemsOf(branch) {
  const list = HIDDEN_STEMS[branch];
  if (!list) return [];
  return list.map((h) => ({
    stem: h.stem,
    hanja: stemHanja(h.stem),
    role: h.role,
    days: h.days,
    ratio: Math.round((h.days / 30) * 100) / 100,
  }));
}

// ───────────────────────────── 십이운성 ─────────────────────────────

export const TWELVE_STAGES = Object.freeze([
  '장생', '목욕', '관대', '임관', '제왕', '쇠', '병', '사', '묘', '절', '태', '양',
]);
export const TWELVE_STAGES_HANJA = Object.freeze([
  '長生', '沐浴', '冠帶', '臨官', '帝旺', '衰', '病', '死', '墓', '絶', '胎', '養',
]);

/** 일간별 장생 지지와 진행 방향(양간 순행 +1, 음간 역행 -1) */
const STAGE_START = Object.freeze({
  갑: { branch: '해', dir: 1 },
  을: { branch: '오', dir: -1 },
  병: { branch: '인', dir: 1 },
  정: { branch: '유', dir: -1 },
  무: { branch: '인', dir: 1 },
  기: { branch: '유', dir: -1 },
  경: { branch: '사', dir: 1 },
  신: { branch: '자', dir: -1 },
  임: { branch: '신', dir: 1 },
  계: { branch: '묘', dir: -1 },
});

/** 일간 × 지지 → 십이운성 표 (10 × 12) */
export const TWELVE_STAGE_TABLE = (() => {
  const table = {};
  for (const stem of STEMS) {
    const { branch, dir } = STAGE_START[stem];
    const start = BRANCHES.indexOf(branch);
    table[stem] = {};
    for (let i = 0; i < 12; i++) {
      const b = BRANCHES[(((start + dir * i) % 12) + 12) % 12];
      table[stem][b] = TWELVE_STAGES[i];
    }
  }
  return Object.freeze(table);
})();

/** 일간 기준 해당 지지의 십이운성 (예: twelveStageOf('갑', '해') → '장생') */
export function twelveStageOf(dayStem, branch) {
  const row = TWELVE_STAGE_TABLE[dayStem];
  return row ? row[branch] ?? null : null;
}

// ───────────────────────────── 형 · 충 · 회 · 합 ─────────────────────────────

/** 천간합: 갑기토, 을경금, 병신수, 정임목, 무계화 */
export const CHEONGAN_HAP = Object.freeze([
  { pair: ['갑', '기'], result: '토' },
  { pair: ['을', '경'], result: '금' },
  { pair: ['병', '신'], result: '수' },
  { pair: ['정', '임'], result: '목' },
  { pair: ['무', '계'], result: '화' },
]);
export const CHEONGAN_CHUNG = Object.freeze([
  ['갑', '경'], ['을', '신'], ['병', '임'], ['정', '계'],
]);

/** 지지 육합 */
export const JIJI_YUKHAP = Object.freeze([
  { pair: ['자', '축'], result: '토' },
  { pair: ['인', '해'], result: '목' },
  { pair: ['묘', '술'], result: '화' },
  { pair: ['진', '유'], result: '금' },
  { pair: ['사', '신'], result: '수' },
  { pair: ['오', '미'], result: '토' },
]);

/** 지지 삼합 (0=생지, 1=왕지, 2=묘지) */
export const JIJI_SAMHAP = Object.freeze([
  { group: ['신', '자', '진'], result: '수' },
  { group: ['해', '묘', '미'], result: '목' },
  { group: ['인', '오', '술'], result: '화' },
  { group: ['사', '유', '축'], result: '금' },
]);

export const JIJI_CHUNG = Object.freeze([
  ['자', '오'], ['축', '미'], ['인', '신'], ['묘', '유'], ['진', '술'], ['사', '해'],
]);

/** 지지 형 — 삼형(인사신·축술미), 상형(자묘), 자형(진·오·유·해) */
export const JIJI_HYEONG = Object.freeze({
  samhyeong: [
    { group: ['인', '사', '신'], label: '인사신' },
    { group: ['축', '술', '미'], label: '축술미' },
  ],
  sanghyeong: [{ pair: ['자', '묘'], label: '자묘' }],
  jahyeong: ['진', '오', '유', '해'],
});

export const JIJI_PA = Object.freeze([
  ['자', '유'], ['축', '진'], ['인', '해'], ['묘', '오'], ['사', '신'], ['술', '미'],
]);

export const JIJI_HAE = Object.freeze([
  ['자', '미'], ['축', '오'], ['인', '사'], ['묘', '진'], ['신', '해'], ['유', '술'],
]);

/** 삼합 두 지지 관계 라벨 — 왕지가 끼면 반합, 아니면 가합(拱合) */
function samhapLabel(b1, b2) {
  for (const s of JIJI_SAMHAP) {
    if (b1 !== b2 && s.group.includes(b1) && s.group.includes(b2)) {
      const hasWang = s.group.indexOf(b1) === 1 || s.group.indexOf(b2) === 1;
      return `${hasWang ? '반합' : '가합'} ${b1}·${b2} → ${s.result}`;
    }
  }
  return null;
}

const samePair = (pair, a, b) =>
  (pair[0] === a && pair[1] === b) || (pair[0] === b && pair[1] === a);

/**
 * 두 기둥({stem, branch}) 사이의 형충회합 관계 목록.
 * @returns {string[]} 예: ['천간합 갑·기 → 토', '지지충 자·오']
 */
export function relationsBetween(a, b) {
  if (!a || !b) return [];
  const out = [];
  const { stem: sa, branch: ba } = a;
  const { stem: sb, branch: bb } = b;

  if (sa && sb) {
    for (const h of CHEONGAN_HAP) {
      if (samePair(h.pair, sa, sb)) out.push(`천간합 ${h.pair[0]}·${h.pair[1]} → ${h.result}`);
    }
    for (const c of CHEONGAN_CHUNG) {
      if (samePair(c, sa, sb)) out.push(`천간충 ${c[0]}·${c[1]}`);
    }
  }

  if (ba && bb) {
    for (const y of JIJI_YUKHAP) {
      if (samePair(y.pair, ba, bb)) out.push(`지지육합 ${y.pair[0]}·${y.pair[1]} → ${y.result}`);
    }
    const sam = samhapLabel(ba, bb);
    if (sam) out.push(`지지${sam}`);
    for (const c of JIJI_CHUNG) {
      if (samePair(c, ba, bb)) out.push(`지지충 ${c[0]}·${c[1]}`);
    }
    for (const g of JIJI_HYEONG.samhyeong) {
      if (ba !== bb && g.group.includes(ba) && g.group.includes(bb)) {
        out.push(`지지형 ${ba}·${bb}(${g.label} 삼형)`);
      }
    }
    for (const g of JIJI_HYEONG.sanghyeong) {
      if (samePair(g.pair, ba, bb)) out.push(`지지형 ${ba}·${bb}(상형)`);
    }
    if (ba === bb && JIJI_HYEONG.jahyeong.includes(ba)) {
      out.push(`지지형 ${ba}·${bb}(자형)`);
    }
    for (const c of JIJI_PA) {
      if (samePair(c, ba, bb)) out.push(`지지파 ${c[0]}·${c[1]}`);
    }
    for (const c of JIJI_HAE) {
      if (samePair(c, ba, bb)) out.push(`지지해 ${c[0]}·${c[1]}`);
    }
  }
  return out;
}

/** 원국 안에서 서로 다른 위치의 기둥 쌍(6쌍) 관계 — 4개 기둥(또는 3개) 받음 */
export function chartRelations(positions) {
  // positions: [{key:'year'|'month'|'day'|'hour', stem, branch}]
  const out = [];
  const keys = ['year', 'month', 'day', 'hour'];
  for (let i = 0; i < positions.length; i++) {
    for (let j = i + 1; j < positions.length; j++) {
      const rel = relationsBetween(positions[i], positions[j]);
      for (const r of rel) {
        out.push({
          between: (keys.indexOf(positions[i].key) <= keys.indexOf(positions[j].key)
            ? [positions[i].key, positions[j].key]
            : [positions[j].key, positions[i].key]),
          relation: r,
        });
      }
    }
  }
  return out;
}

/** 한 기둥을 기준 기둥 목록에 대조해 관계 라벨만 돌려준다 (운에서 사용) */
export function relationLabelsTo(target, others) {
  const labels = [];
  for (const o of others) {
    for (const r of relationsBetween(target, o)) {
      if (!labels.includes(r)) labels.push(r);
    }
  }
  return labels;
}

// ───────────────────────────── 대표 신살 8종 ─────────────────────────────

const SAMHAP_GROUP = (branch) => {
  for (const s of JIJI_SAMHAP) {
    if (s.group.includes(branch)) return s;
  }
  return null;
};
/** 삼합 그룹(생지 기준) → 도화·역마·화개 지지 */
export const SINSAL_TARGETS = Object.freeze({
  인오술: { 도화: '묘', 역마: '신', 화개: '술' },
  신자진: { 도화: '유', 역마: '인', 화개: '진' },
  해묘미: { 도화: '자', 역마: '사', 화개: '미' },
  사유축: { 도화: '오', 역마: '해', 화개: '축' },
});
const SAMHAP_GROUP_KEY = (branch) => {
  for (const s of JIJI_SAMHAP) {
    if (s.group.includes(branch)) {
      const key = s.group.join('');
      if (key in SINSAL_TARGETS) return key;
    }
  }
  return null;
};

/** 천을귀인 — 일간 기준 두 지지 */
export const CHEONEUL_BY_DAY_STEM = Object.freeze({
  갑: ['축', '미'], 을: ['자', '신'], 병: ['해', '유'], 정: ['해', '유'], 무: ['축', '미'],
  기: ['자', '신'], 경: ['축', '미'], 신: ['인', '오'], 임: ['묘', '사'], 계: ['묘', '사'],
});

/** 문창귀인 — 일간 기준 지지 */
export const MUNCHANG_BY_DAY_STEM = Object.freeze({
  갑: '사', 을: '오', 병: '신', 정: '유', 무: '신', 기: '유', 경: '해', 신: '자', 임: '인', 계: '묘',
});

/** 양인 — 양간(갑·병·무·경·임) 기준 */
export const YANGIN_BY_DAY_STEM = Object.freeze({
  갑: '묘', 병: '오', 무: '오', 경: '유', 임: '자',
});

/** 괴강 — 일주 기준 4주 */
export const GWAEGANG_DAY_PILLARS = Object.freeze(['경진', '경술', '임진', '임술']);

/** 삼재 — 년지 삼합 그룹 기준 3지지 */
export const SAMJAE_BY_YEAR_BRANCH = Object.freeze({
  인오술: ['신', '유', '술'],
  신자진: ['인', '묘', '진'],
  해묘미: ['사', '오', '미'],
  사유축: ['해', '자', '축'],
});

/** 대표 신살 8종 메타 */
export const SINSAL_8 = Object.freeze([
  { id: 'dohwa', name: '도화', hanja: '桃花', prefix: '도화살', basis: '년지·일지 삼합', kind: 'chart', hint: '사람과 어울리며 눈길을 끄는 결' },
  { id: 'yeokma', name: '역마', hanja: '驛馬', prefix: '역마살', basis: '년지·일지 삼합', kind: 'chart', hint: '자리를 옮기며 움직이는 결' },
  { id: 'hwagae', name: '화개', hanja: '華蓋', prefix: '화개살', basis: '년지·일지 삼합', kind: 'chart', hint: '혼자 몰입하며 깊어지는 결' },
  { id: 'cheoneul', name: '천을귀인', hanja: '天乙貴人', prefix: '천을귀인', basis: '일간', kind: 'chart', hint: '도움을 주고받는 결' },
  { id: 'munchang', name: '문창귀인', hanja: '文昌貴人', prefix: '문창귀인', basis: '일간', kind: 'chart', hint: '글과 배움으로 빛나는 결' },
  { id: 'yangin', name: '양인', hanja: '羊刃', prefix: '양인살', basis: '일간(양간)', kind: 'chart', hint: '추진력이 단단한 결' },
  { id: 'gwaegang', name: '괴강', hanja: '魁罡', prefix: '괴강살', basis: '일주', kind: 'chart', hint: '중심이 또렷한 결' },
  { id: 'samjae', name: '삼재', hanja: '三災', prefix: '삼재', basis: '년지·세운', kind: 'year', hint: '준비와 정리로 채워 가는 시기' },
]);

/**
 * 원국(pillars)의 대표 신살(삼재 제외 7종) 조회.
 * @param {{year?:{stem,branch}, month?:..., day?:..., hour?:...|null}} pillars
 * @returns {Array<{id, name, hanja, prefix, basis, where: string[], note: string}>}
 */
export function getChartSinsal(pillars) {
  const out = [];
  const present = ['year', 'month', 'day', 'hour']
    .filter((k) => pillars && pillars[k])
    .map((k) => ({ key: k, branch: pillars[k].branch, stem: pillars[k].stem }));
  if (!present.length) return out;

  const dayStem = pillars.day?.stem;
  const dayBranch = pillars.day?.branch;
  const yearBranch = pillars.year?.branch;

  const whereBranches = (targets, excludeKeys = []) =>
    present.filter((p) => targets.includes(p.branch) && !excludeKeys.includes(p.key)).map((p) => p.key);

  // 도화·역마·화개: 년지와 일지 삼합 기준
  for (const id of ['dohwa', 'yeokma', 'hwagae']) {
    const meta = SINSAL_8.find((s) => s.id === id);
    const name = meta.name;
    const where = new Set();
    for (const base of [yearBranch, dayBranch]) {
      const key = SAMHAP_GROUP_KEY(base);
      if (!key) continue;
      const target = SINSAL_TARGETS[key][name];
      for (const k of whereBranches([target])) where.add(k);
    }
    // 기준 지지 자신이 대상이 되는 경우(예: 일지가 도화)도 신살로 본다 — 위 whereBranches가 포함
    if (where.size) {
      out.push({
        id, name, hanja: meta.hanja, prefix: meta.prefix, basis: meta.basis,
        where: ['year', 'month', 'day', 'hour'].filter((k) => where.has(k)),
        note: '',
      });
    }
  }

  // 천을귀인
  if (dayStem && CHEONEUL_BY_DAY_STEM[dayStem]) {
    const where = whereBranches(CHEONEUL_BY_DAY_STEM[dayStem]);
    if (where.length) {
      const m = SINSAL_8.find((s) => s.id === 'cheoneul');
      out.push({ id: 'cheoneul', name: m.name, hanja: m.hanja, prefix: m.prefix, basis: m.basis, where, note: '' });
    }
  }
  // 문창귀인
  if (dayStem && MUNCHANG_BY_DAY_STEM[dayStem]) {
    const where = whereBranches([MUNCHANG_BY_DAY_STEM[dayStem]]);
    if (where.length) {
      const m = SINSAL_8.find((s) => s.id === 'munchang');
      out.push({ id: 'munchang', name: m.name, hanja: m.hanja, prefix: m.prefix, basis: m.basis, where, note: '' });
    }
  }
  // 양인 (양간만)
  if (dayStem && YANGIN_BY_DAY_STEM[dayStem]) {
    const where = whereBranches([YANGIN_BY_DAY_STEM[dayStem]]);
    if (where.length) {
      const m = SINSAL_8.find((s) => s.id === 'yangin');
      out.push({ id: 'yangin', name: m.name, hanja: m.hanja, prefix: m.prefix, basis: m.basis, where, note: '양간 기준' });
    }
  }
  // 괴강 (일주)
  if (pillars.day && GWAEGANG_DAY_PILLARS.includes(`${pillars.day.stem}${pillars.day.branch}`)) {
    const m = SINSAL_8.find((s) => s.id === 'gwaegang');
    out.push({ id: 'gwaegang', name: m.name, hanja: m.hanja, prefix: m.prefix, basis: m.basis, where: ['day'], note: '일주 기준' });
  }
  return out;
}

/**
 * 세운(연지) 기준 삼재 여부.
 * @param {string} yearBranch 세운 지지
 * @param {string} birthYearBranch 년지
 */
export function getSamjae(yearBranch, birthYearBranch) {
  const key = SAMHAP_GROUP_KEY(birthYearBranch);
  if (!key) return null;
  const trio = SAMJAE_BY_YEAR_BRANCH[key];
  const idx = trio.indexOf(yearBranch);
  if (idx < 0) return null;
  return {
    id: 'samjae',
    name: '삼재',
    hanja: '三災',
    stage: ['초삼재', '중삼재', '말삼재'][idx],
    index: idx,
    trio,
  };
}

export default {
  EXTRA_VERSION,
  EXTRA_CONVENTIONS,
  STEMS, BRANCHES, STEMS_HANJA, BRANCHES_HANJA, ELEMENTS, ELEMENT_KEY, KEY_ELEMENT, ELEMENT_INFO,
  ELEMENT_GENERATES, ELEMENT_CONTROLS,
  TEN_GODS, TEN_GOD_INFO,
  HIDDEN_STEMS, hiddenStemsOf,
  TWELVE_STAGES, TWELVE_STAGES_HANJA, TWELVE_STAGE_TABLE, twelveStageOf,
  CHEONGAN_HAP, CHEONGAN_CHUNG, JIJI_YUKHAP, JIJI_SAMHAP, JIJI_CHUNG, JIJI_HYEONG, JIJI_PA, JIJI_HAE,
  relationsBetween, chartRelations, relationLabelsTo,
  SINSAL_8, SINSAL_TARGETS, CHEONEUL_BY_DAY_STEM, MUNCHANG_BY_DAY_STEM, YANGIN_BY_DAY_STEM,
  GWAEGANG_DAY_PILLARS, SAMJAE_BY_YEAR_BRANCH, getChartSinsal, getSamjae,
};
