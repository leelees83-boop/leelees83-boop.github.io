/**
 * 한밤사주 — 상세 풀이 엔진 (saju-detail.js, 2027-01-01 님 통화 "상세 풀이 엔진 전부 만들어야지"
 *  + "상세 풀이 누르면 다른 화면으로 전환되고 연출 로딩 간단하게 뜨고 상세 풀이 쫙 펼쳐지고 내 이력에도 저장")
 *
 * 메뉴 3개 (나머지 상세는 saju-more.js 의 일 심화·월운·연운·토정비결·이사·좋은 날을 같은 화면에서 씀):
 *   chart_deep  정통 사주 상세 (본바탕·일주·성격·오행 처방·일·돈·사람·몸·신살·인생 흐름·한 줄)
 *   compat_deep 궁합 상세 (두 사람 카드·서로에게 어떤 사람·잘 맞는 점·부딪히는 점·말 거는 법·함께하면 좋은 것)
 *   luck_deep   대운·세운 상세 (지금 10년·다음 10년·여덟 기둥 한 줄씩·앞으로 3년·지금 할 일)
 * 돌려주는 모양은 saju-menus.js 의 MenuResult 와 같아. 계산은 기존 엔진 값만 읽고, 엔진 파일은 고치지 않아.
 * 문장은 전부 한밤사주가 새로 쓴 것. 적중·단정·겁주는 말, 다른 서비스 이름·문구 없음.
 */
import { getTenGod } from './vendor/manseryeok-2.0.0.esm.js';
import { menu, DISCLAIMERS } from './saju-menus.js';
import { TEN_GOD_INFO, getChartSinsal } from './saju-extra.js';
import { cardOfPillar } from './saju-60gapja.js';

const EL_KEY = { 목: 'wood', 화: 'fire', 토: 'earth', 금: 'metal', 수: 'water' };
const EL_OF_KEY = { wood: '목', fire: '화', earth: '토', metal: '금', water: '수' };
const MAIN_HIDDEN = { 자: '계', 축: '기', 인: '갑', 묘: '을', 진: '무', 사: '병', 오: '정', 미: '기', 신: '경', 유: '신', 술: '무', 해: '임' };
const STEM_HANJA = { 갑: '甲', 을: '乙', 병: '丙', 정: '丁', 무: '戊', 기: '己', 경: '庚', 신: '辛', 임: '壬', 계: '癸' };

function nowIso() { return new Date(Date.now() + 9 * 36e5).toISOString().replace('Z', '+09:00'); }
function need(ctx) { if (!ctx || !ctx.me || !ctx.me.pillars) throw new RangeError('먼저 생년월일을 넣고 내 사주 펼치기를 눌러 줘.'); return ctx.me; }
function wrap(id, summary3, blocks, next, badges, meta) {
  return { menu: id, summary3, blocks, next, badges, disclaimers: [...DISCLAIMERS],
    meta: Object.assign({ engine: 'manseryeok@2.0', module: 'saju-detail@1', schemaVersion: '1.0', computedAt: nowIso() }, meta || {}) };
}
/* 받침 따라 조사 고르기 */
function bat(w) { const c = String(w).replace(/\(.*?\)$/, '').trim().slice(-1).charCodeAt(0); return c >= 0xac00 && c <= 0xd7a3 && (c - 0xac00) % 28 !== 0; }
const J = { eun: (w) => w + (bat(w) ? '은' : '는'), iga: (w) => w + (bat(w) ? '이' : '가'), wa: (w) => w + (bat(w) ? '과' : '와'), ye: (w) => w + (bat(w) ? '이에요' : '예요'), eul: (w) => w + (bat(w) ? '을' : '를') };
function relEasy(note) { const n = String(note || ''); if (/충/.test(n)) return '부딪히는 결이 있어 그 자리에 변화가 생기기 쉬워요. 급한 결정은 한 번 더 살펴요.'; if (/합/.test(n)) return '손잡는 결이 있어 도와주는 사람과 인연이 생기기 쉬워요.'; if (/형|해|파/.test(n)) return '살짝 긴장하는 결이 있어 말과 서류를 한 번 더 살펴요.'; return ''; }
const grpOf = (tg) => (TEN_GOD_INFO[tg] || {}).group || '';

/* ───────── 일간 열 가지 ───────── */
const DAY = {
  갑: { img: '곧게 뻗은 큰 나무', nature: '한 번 정한 방향으로 곧게 자라는 사람이에요. 시작하는 힘이 좋고, 남보다 먼저 길을 내는 데 익숙해요.', strong: '큰 그림을 보고 앞장서는 힘, 어려운 사람을 그냥 지나치지 못하는 마음이 강점이에요.', care: '꺾이기보다 버티다 지치기 쉬워요. 가끔은 가지를 쳐 내듯 맡은 일을 덜어 내요.', work: '새 일을 여는 자리, 기획·교육·사람을 이끄는 일에서 힘이 나요.', love: '든든하게 지켜 주는 연애를 해요. 마음을 말로 꺼내는 연습이 관계를 더 부드럽게 해요.' },
  을: { img: '바람에 휘어도 다시 서는 풀과 덩굴', nature: '부드럽게 휘면서 끝내 자리를 넓히는 사람이에요. 환경을 읽고 길을 찾는 눈이 밝아요.', strong: '사람 사이를 잇는 감각, 어디서든 뿌리내리는 적응력이 강점이에요.', care: '남의 기분에 맞추다 내 마음을 놓치기 쉬워요. 싫은 건 작게라도 말해 봐요.', work: '조율·디자인·관계를 다루는 일, 섬세함이 필요한 자리에서 빛나요.', love: '다정하게 곁을 채우는 연애를 해요. 기대고 싶은 마음도 솔직하게 보여 줘요.' },
  병: { img: '온 세상을 비추는 한낮의 해', nature: '밝고 따뜻해서 있는 자리를 환하게 만드는 사람이에요. 숨기기보다 드러내는 편이 편해요.', strong: '사람을 모으는 힘, 망설이는 사람의 등을 밀어 주는 열정이 강점이에요.', care: '뜨겁게 타오르다 한꺼번에 지치기 쉬워요. 해도 지는 시간이 있듯 쉬는 때를 정해 두어요.', work: '발표·홍보·무대처럼 사람 앞에 서는 일, 분위기를 띄우는 자리에서 힘이 나요.', love: '마음을 숨기지 않는 시원한 연애를 해요. 상대의 속도도 한 번씩 살펴 줘요.' },
  정: { img: '어둠 속을 지키는 등불', nature: '조용하지만 오래 타는 불처럼 한 사람, 한 가지를 깊게 비추는 사람이에요.', strong: '세심한 배려, 남들이 놓친 것을 알아보는 눈, 끝까지 지키는 마음이 강점이에요.', care: '속으로 삭이는 일이 많아요. 마음에 걸리는 건 쌓이기 전에 꺼내 놓아요.', work: '연구·상담·글·기술처럼 한곳을 깊이 파는 일에서 빛나요.', love: '은은하고 깊은 연애를 해요. 작은 표현을 자주 하면 상대가 마음을 더 잘 알아봐요.' },
  무: { img: '넓고 묵직한 산', nature: '쉽게 흔들리지 않고 사람들을 품어 주는 사람이에요. 믿고 기대기 좋은 자리예요.', strong: '꾸준함과 책임감, 한가운데서 중심을 잡는 힘이 강점이에요.', care: '움직이기까지 오래 걸려 기회를 흘려보내기도 해요. 작은 일부터 먼저 발을 떼 봐요.', work: '관리·운영·부동산·중재처럼 큰 틀을 붙잡는 일에서 힘이 나요.', love: '변함없이 곁을 지키는 연애를 해요. 가끔은 먼저 새로운 걸 제안해 봐요.' },
  기: { img: '씨앗을 품는 기름진 밭', nature: '사람과 일을 길러 내는 사람이에요. 실속을 챙기고 살림을 가꾸는 솜씨가 있어요.', strong: '돌봄과 꼼꼼함, 작은 것을 모아 크게 만드는 힘이 강점이에요.', care: '걱정이 많아 생각이 길어지기 쉬워요. 걱정 목록을 적고 할 수 있는 것만 골라요.', work: '교육·돌봄·살림·회계처럼 차곡차곡 가꾸는 일에서 빛나요.', love: '챙겨 주며 깊어지는 연애를 해요. 받는 것에도 익숙해져 봐요.' },
  경: { img: '단단하게 벼린 쇠와 바위', nature: '옳고 그름이 또렷하고 결단이 빠른 사람이에요. 한 번 맺은 의리는 오래 가요.', strong: '추진력과 결단, 어려운 일을 맡아 끝내는 단단함이 강점이에요.', care: '말이 날카롭게 닿을 때가 있어요. 결론 앞에 한마디 공감을 붙여 봐요.', work: '기술·운동·법·현장처럼 결단과 실행이 필요한 일에서 힘이 나요.', love: '믿음직하고 솔직한 연애를 해요. 부드러운 말 한마디가 큰 힘이 돼요.' },
  신: { img: '곱게 다듬은 보석', nature: '섬세하고 기준이 높은 사람이에요. 아름다운 것, 정확한 것에 마음이 가요.', strong: '완성도를 높이는 눈, 깔끔한 마무리, 자기만의 취향이 강점이에요.', care: '스스로에게 엄격해 쉽게 지쳐요. 잘한 것 하나를 먼저 세어 봐요.', work: '디자인·분석·금융·장인 일처럼 정교함이 필요한 자리에서 빛나요.', love: '아끼고 가꾸는 연애를 해요. 서운함은 작을 때 말해야 빛이 바래지 않아요.' },
  임: { img: '멀리 흐르는 큰 물', nature: '생각이 깊고 시야가 넓은 사람이에요. 흐르듯 여러 곳을 오가며 배우는 게 편해요.', strong: '지혜와 포용력, 막힌 곳을 돌아 흐르는 유연함이 강점이에요.', care: '마음이 여러 갈래로 흩어지기 쉬워요. 한 번에 하나의 물길만 열어요.', work: '기획·무역·연구·여행처럼 넓게 보고 연결하는 일에서 힘이 나요.', love: '자유로우면서 깊은 연애를 해요. 내 계획을 상대와 나누면 더 가까워져요.' },
  계: { img: '조용히 스미는 이슬과 빗물', nature: '감수성이 섬세하고 직감이 밝은 사람이에요. 드러나지 않게 주변을 적셔 줘요.', strong: '공감과 상상력, 남의 마음을 먼저 알아채는 힘이 강점이에요.', care: '남의 감정까지 떠안아 무거워지기 쉬워요. 내 마음부터 말려 주는 시간을 가져요.', work: '예술·상담·연구·기획처럼 섬세한 감각이 필요한 일에서 빛나요.', love: '마음을 깊이 나누는 연애를 해요. 느낀 걸 말로 확인하면 오해가 줄어요.' },
};

/* ───────── 십신 다섯 무리 ───────── */
const GRP = {
  비겁: { name: '나를 세우는 힘(비겁)', many: '스스로 판단하고 밀고 나가는 힘이 커요. 남에게 기대기보다 내 손으로 해내는 쪽이 편해요.', none: '나를 앞세우는 힘은 조용한 편이라, 중요한 자리에서는 내 몫을 분명히 말하는 연습이 도움이 돼요.', work: '독립적으로 맡는 일, 내 이름을 걸고 하는 일', money: '벌면 함께 쓰는 마음이 커요. 나눌 돈과 지킬 돈을 통장부터 나눠 두면 좋아요.' },
  식상: { name: '표현하고 만드는 힘(식상)', many: '생각을 말과 작품으로 꺼내는 힘이 커요. 재능을 밖으로 드러낼 때 운이 움직여요.', none: '표현은 아끼는 편이라 속마음이 잘 안 보일 수 있어요. 일기나 메모처럼 작게 꺼내는 길을 만들어 봐요.', work: '만들고 가르치고 알리는 일', money: '재능이 곧 돈길이에요. 잘하는 걸 작은 상품으로 만들어 보면 흐름이 생겨요.' },
  재성: { name: '거두고 꾸리는 힘(재성)', many: '현실 감각이 밝고 셈이 빨라요. 사람과 돈, 일을 굴리며 결과를 만드는 힘이 커요.', none: '돈 욕심은 적은 편이라 셈이 느슨해지기 쉬워요. 한 달에 한 번 들고 나는 돈을 적어 보면 충분해요.', work: '성과가 숫자로 보이는 일, 사람과 물건을 다루는 일', money: '들어오는 길이 여러 갈래예요. 모으는 통장 하나를 정해 자동으로 떼어 두면 남아요.' },
  관성: { name: '지키고 다스리는 힘(관성)', many: '책임감이 크고 약속을 잘 지켜요. 틀 안에서 반듯하게 해낼 때 인정받아요.', none: '규칙에 얽매이지 않는 편이라 자유로운 자리에서 힘이 나요. 대신 마감만은 달력에 먼저 적어 두어요.', work: '조직·공공·관리처럼 믿음이 중요한 일', money: '고정적으로 들어오는 돈과 잘 맞아요. 꾸준한 저축이 가장 든든한 길이에요.' },
  인성: { name: '배우고 품는 힘(인성)', many: '배우고 생각하는 힘이 커요. 자격과 공부, 좋은 사람의 도움이 운을 열어 줘요.', none: '배움을 오래 붙잡기보다 해 보며 익히는 편이에요. 짧은 강의 하나를 끝까지 들어 보면 힘이 붙어요.', work: '공부·연구·자격이 힘이 되는 일', money: '쓰기보다 지키는 편이 편해요. 배움에 쓰는 돈은 나중에 돌아와요.' },
};
const GRP_ORDER = ['비겁', '식상', '재성', '관성', '인성'];

/* ───────── 오행 처방 ───────── */
const ELX = {
  목: { color: '초록·연두', dir: '동쪽', season: '봄', do: '아침 산책, 화분 기르기, 새 계획 적기', lack: '시작하는 힘이 조용한 편이에요. 작은 일부터 바로 손을 대 보면 흐름이 붙어요.', many: '뻗어 나가는 힘이 넘쳐 벌여 놓은 일이 많아지기 쉬워요. 하나를 끝내고 다음으로 가요.' },
  화: { color: '빨강 대신 분홍·보라', dir: '남쪽', season: '여름', do: '햇볕 쬐기, 사람 만나기, 좋아하는 걸 소리 내어 말하기', lack: '드러내는 힘이 조용한 편이에요. 잘한 일을 한 번씩 밖에 알리면 기회가 와요.', many: '마음이 빨리 달아올라요. 큰 결정 앞에서는 하룻밤 재우는 습관이 도움이 돼요.' },
  토: { color: '베이지·황토', dir: '가운데', season: '환절기', do: '정해진 시간에 밥 먹기, 정리 정돈, 흙 만지기', lack: '중심을 잡아 주는 힘이 조용해요. 하루 일과를 같은 시간에 시작하면 마음이 단단해져요.', many: '생각이 무겁게 쌓이기 쉬워요. 몸을 가볍게 움직이면 마음도 풀려요.' },
  금: { color: '흰색·은색', dir: '서쪽', season: '가을', do: '필요 없는 물건 비우기, 규칙 하나 정하기, 깊은 숨 쉬기', lack: '끊고 맺는 힘이 조용해요. 거절할 일을 하나씩 정해 두면 에너지가 남아요.', many: '기준이 높아 나와 남을 몰아붙이기 쉬워요. 오늘 잘한 것 세 가지를 먼저 적어 봐요.' },
  수: { color: '남색·검정', dir: '북쪽', season: '겨울', do: '물 자주 마시기, 일찍 자기, 혼자 생각하는 시간', lack: '쉬고 생각을 고르는 힘이 조용해요. 잠자기 전 10분 휴대폰을 내려놓는 것부터 해 봐요.', many: '생각이 깊어 걱정으로 번지기 쉬워요. 생각을 적어 밖으로 꺼내면 가벼워져요.' },
};

/* ───────── 신살 ───────── */
const SIN = {
  천을귀인: '어려울 때 손 내밀어 주는 사람이 곁에 생기기 쉬운 자리예요. 도움을 청하는 걸 부끄러워하지 않아도 돼요.',
  문창귀인: '배우고 글 쓰는 일에 밝은 자리예요. 기록하고 정리하는 습관이 큰 힘이 돼요.',
  도화살: '사람의 눈길을 끄는 매력이 있는 자리예요. 좋은 인연도 많이 오니, 마음 주는 사람은 천천히 골라요.',
  역마살: '움직이고 옮겨 다니며 기회를 만나는 자리예요. 여행·이동·새 환경이 운을 열어 줘요.',
  화개살: '혼자 깊이 파고드는 시간에 빛나는 자리예요. 예술·종교·공부처럼 안으로 가꾸는 일과 잘 맞아요.',
  양인살: '밀어붙이는 힘이 아주 센 자리예요. 그 힘을 운동이나 일에 쓰면 든든한 무기가 돼요.',
  괴강살: '뜻이 굵고 기세가 강한 자리예요. 큰일을 맡을 힘이 되니, 말투만 한 번 부드럽게 다듬어요.',
};

/* ───────── 대운 10년 한 줄 ───────── */
const DECADE = {
  비겁: '내 힘으로 서는 10년이에요. 독립·창업·내 이름 걸기처럼 스스로 결정하는 일이 늘어요.',
  식상: '표현하고 만드는 10년이에요. 재능을 꺼내고 결과물을 쌓기 좋아요.',
  재성: '거두고 꾸리는 10년이에요. 일과 돈, 사람을 굴리며 살림이 커지기 쉬워요.',
  관성: '자리 잡고 책임지는 10년이에요. 맡는 일이 무거워지는 만큼 인정도 따라와요.',
  인성: '배우고 채우는 10년이에요. 공부·자격·좋은 스승이 다음 길을 열어 줘요.',
};

function groupCount(me) {
  const c = { 비겁: 0, 식상: 0, 재성: 0, 관성: 0, 인성: 0 };
  for (const k of ['year', 'month', 'day', 'hour']) {
    const p = me.pillars[k]; if (!p) continue;
    if (k !== 'day' && grpOf(p.tenGodStem)) c[grpOf(p.tenGodStem)]++;
    if (grpOf(p.tenGodBranch)) c[grpOf(p.tenGodBranch)]++;
  }
  return c;
}
function elLists(me) {
  const e = me.elements || {};
  return { dom: e.dominant || [], lack: e.lacking || [], cnt: Object.fromEntries(Object.keys(EL_OF_KEY).map((k) => [EL_OF_KEY[k], e[k] || 0])) };
}

/* ═════════ 정통 사주 상세 ═════════ */
function chartDeep(ctx) {
  const me = need(ctx);
  const dp = me.pillars.day, ds = dp.stem, D = DAY[ds];
  const card = cardOfPillar(dp.kor);
  const gc = groupCount(me);
  const sorted = GRP_ORDER.slice().sort((a, b) => gc[b] - gc[a]);
  const top = sorted[0], top2 = sorted[1], none = GRP_ORDER.filter((g) => gc[g] === 0);
  const { dom, lack, cnt } = elLists(me);
  const weakest = lack.length ? lack : Object.keys(cnt).sort((a, b) => cnt[a] - cnt[b]).slice(0, 1);
  const monthG = grpOf(me.pillars.month.tenGodBranch);
  const spouseTg = dp.tenGodBranch, spouseG = grpOf(spouseTg);
  let sin = [];
  try { sin = (getChartSinsal(me.pillars) || []).map((x) => x.prefix || x.name || x).filter((n) => typeof n === 'string'); } catch (_) {}
  sin = [...new Set(sin)].filter((n) => SIN[n]).slice(0, 4);
  let luckItems = [], curIdx = -1;
  try {
    const L = menu('luck', { me });
    const tl = L.blocks.find((b) => b.type === 'timeline' && /대운/.test(b.title || ''));
    if (tl) { luckItems = tl.items; curIdx = tl.items.findIndex((x) => x.highlight); }
  } catch (_) {}

  const blocks = [
    { type: 'cards', title: '내 일주 카드', items: [{ no: card.no, label: dp.kor + '일주 · ' + card.alias, text: (card.kw || card.keywords || []).join(' · ') || D.img }] },
    { type: 'text', title: '1. 나의 본바탕 · ' + ds + '(' + STEM_HANJA[ds] + ')', lines: [`일간 ${J.eun(ds)} ${J.ye(D.img)}.`, D.nature, D.strong, D.care] },
    { type: 'text', title: '2. 마음이 기대는 자리', lines: [
      `태어난 달 자리에는 ${J.iga(me.pillars.month.tenGodBranch)} 놓여 있어요. ${(TEN_GOD_INFO[me.pillars.month.tenGodBranch] || {}).easy || ''}이에요.`,
      monthG ? `그래서 삶의 바탕에는 ${GRP[monthG].name}이 흘러요. ${GRP[monthG].many}` : '',
    ].filter(Boolean) },
    { type: 'bars', title: '3. 성격의 결 · 다섯 가지 힘', total: 7, items: GRP_ORDER.map((g) => ({ key: g, label: GRP[g].name.replace(/\(.+\)/, ''), count: gc[g] })) },
    { type: 'text', title: '가장 큰 힘과 비어 있는 힘', lines: [
      `가장 큰 힘은 ${GRP[top].name}이에요. ${GRP[top].many}`,
      gc[top2] ? `그 곁을 ${GRP[top2].name}이 받쳐 줘요.` : '',
      none.length ? `${J.eun(none.map((g) => GRP[g].name).join(', '))} 비어 있어요. ${GRP[none[0]].none}` : '다섯 가지 힘이 모두 자리해 한쪽으로 크게 치우치지 않아요.',
    ].filter(Boolean) },
    { type: 'list', title: '4. 오행 처방 · 채우면 편해지는 기운', items: weakest.map((e) => ({ label: `${e} 기운 채우기 · ${ELX[e].color}`, text: `${ELX[e].lack} 방향은 ${ELX[e].dir}, 계절은 ${ELX[e].season}이 편해요. 해 보면 좋은 것: ${ELX[e].do}.` }))
      .concat(dom.map((e) => ({ label: `${e} 기운 덜어 내기`, text: ELX[e].many }))) },
    { type: 'list', title: '5. 일·적성', items: [
      { label: '타고난 결', text: D.work },
      { label: '힘이 나는 환경', text: `${GRP[top].work}에서 내 힘이 가장 잘 쓰여요.` },
      { label: '한 걸음 더', text: none.includes('식상') ? '결과물을 밖에 보여 주는 연습을 하면 평가가 달라져요.' : none.includes('관성') ? '마감과 약속을 먼저 지키면 믿음이 빠르게 쌓여요.' : '잘하는 걸 한 가지로 좁혀 이름을 붙여 보세요.' },
    ] },
    { type: 'list', title: '6. 돈', items: [
      { label: '돈이 들어오는 결', text: GRP[gc['재성'] ? '재성' : top].money },
      { label: '지키는 습관', text: gc['재성'] >= 3 ? '들고 나는 돈이 커서, 큰 결제는 하루 재워 두고 정해요.' : gc['재성'] === 0 ? '셈이 느슨해지기 쉬워요. 고정 지출부터 한 장에 적어 두어요.' : '모으는 날을 정해 두면 돈이 차곡차곡 남아요.' },
    ] },
    { type: 'list', title: '7. 사람·연애', items: [
      { label: '연애할 때 나는', text: D.love },
      { label: '곁에 두면 좋은 사람', text: spouseG ? `배우자 자리(일지)에는 ${J.iga(spouseTg)} 있어요. ${{ 비겁: '친구처럼 편한 사람, 나란히 걷는 사람과 잘 맞아요.', 식상: '나를 웃게 하고 말이 잘 통하는 사람과 잘 맞아요.', 재성: '현실 감각이 있고 생활을 함께 꾸리는 사람과 잘 맞아요.', 관성: '믿음직하고 약속을 지키는 사람과 잘 맞아요.', 인성: '나를 이해해 주고 배울 점이 있는 사람과 잘 맞아요.' }[spouseG]}` : '나와 속도가 비슷한 사람과 편하게 이어져요.' },
    ] },
    { type: 'list', title: '8. 몸·마음 리듬', items: [
      { label: '쉬는 법', text: `${weakest.map((e) => ELX[e].do.split(',')[0]).join(', ')}처럼 비어 있는 기운을 채우는 쉼이 잘 맞아요.` },
      { label: '무리하기 쉬운 때', text: dom.length ? `${dom.join('·')} 기운이 센 만큼 ${ELX[dom[0]].season}에는 일정을 조금 느슨하게 잡아요.` : '바쁜 시기에도 잠드는 시간만은 지켜 주세요.' },
    ] },
  ];
  if (sin.length) blocks.push({ type: 'list', title: '9. 내 사주에 있는 별', items: sin.map((n) => ({ label: n, text: SIN[n] })) });
  if (luckItems.length) {
    const cur = luckItems[curIdx >= 0 ? curIdx : 0];
    const tgCur = cur && cur.text ? (Object.keys(TEN_GOD_INFO).find((k) => cur.text.includes(TEN_GOD_INFO[k].easy)) || '') : '';
    /* 01-01 님 "열린 유료는 막아": 10년마다 전체 흐름표는 유료 '대운·세운'(달 10개) 몫이라, 무료 상세에는 지금 10년 한 줄만 */
    blocks.push({ type: 'text', title: '10. 인생 흐름 · 지금 10년', lines: [tgCur ? `지금은 ${cur.text.split(' · ')[0]} 대운이에요.` : '지금 지나는 10년의 흐름이 이어지고 있어요.', tgCur ? DECADE[grpOf(tgCur)] : '', '지나온 10년과 앞으로의 10년 흐름 전체는 아래 \'대운·세운 상세 보기\'(달 10개)에서 펼쳐져요.'].filter(Boolean) });
  }
  else blocks.push({ type: 'text', title: '10. 인생 흐름 · 10년마다', lines: ['성별을 고르고 다시 펼치면 10년마다 바뀌는 대운 흐름도 함께 보여 줘요.'] });
  blocks.push({ type: 'text', title: '한밤의 한 줄', lines: [`${D.img}처럼, ${GRP[top].name.replace(/\(.+\)/, '')}을 믿고 ${weakest[0]} 기운을 조금씩 채워 가면 돼요.`] });

  return wrap('chart_deep', [
    `${dp.kor}일주, ${J.eul(D.img)} 닮은 사람이에요.`,
    `가장 큰 힘은 ${GRP[top].name}이에요.`,
    `${weakest[0]} 기운(${ELX[weakest[0]].color})을 채우면 균형이 편해져요.`,
  ], blocks, { menu: 'luck_deep', label: '대운·세운 상세 보기' }, ['정통 사주 상세', dp.kor + '일주', '열 갈래 풀이'], { dayPillar: dp.kor });
}

/* ═════════ 궁합 상세 ═════════ */
const TALK = {
  비겁: '친구처럼 대해 주는 걸 좋아해요. 의견을 물어봐 주면 마음이 열려요.',
  식상: '말과 웃음이 통할 때 가까워져요. 가벼운 수다가 가장 좋은 대화예요.',
  재성: '구체적인 계획을 함께 세울 때 가까워져요. 날짜와 장소를 먼저 정해 봐요.',
  관성: '약속을 지켜 줄 때 믿음이 쌓여요. 작은 약속부터 꼭 지켜 줘요.',
  인성: '이야기를 끝까지 들어 줄 때 마음을 열어요. 조언보다 공감이 먼저예요.',
};
const TOGETHER = {
  목: '함께 걷기, 새로운 걸 같이 배우기', 화: '햇볕 좋은 날 나들이, 공연이나 전시 보기', 토: '집밥 해 먹기, 함께 정리하기',
  금: '함께 운동하기, 버킷리스트 정리하기', 수: '밤 산책, 조용한 카페에서 긴 이야기',
};
function compatDeep(ctx) {
  const me = need(ctx);
  if (!ctx.other || !ctx.other.pillars) throw new RangeError('상대 정보를 넣고 궁합을 먼저 봐 줘.');
  const o = ctx.other, mode = ctx.mode || 'romance';
  const base = menu('compat', { me, other: o, mode });
  const bars = base.blocks.find((b) => b.type === 'bars');
  const axes = bars ? bars.items.slice().sort((a, b) => b.score - a.score) : [];
  const why = base.blocks.find((b) => b.type === 'list');
  const reason = (lbl) => { const it = why && why.items.find((x) => x.label.startsWith(lbl)); return it ? it.text.replace(/([가-힣])을 생하는/g, (m, c) => c + (bat(c) ? '을' : '를') + ' 생하는') : ''; };
  const c1 = cardOfPillar(me.pillars.day.kor), c2 = cardOfPillar(o.pillars.day.kor);
  const heToMe = getTenGod(me.pillars.day.stem, o.pillars.day.stem), meToHe = getTenGod(o.pillars.day.stem, me.pillars.day.stem);
  const e1 = elLists(me), e2 = elLists(o);
  const fill = Object.keys(ELX).filter((e) => e2.lack.includes(e) && e1.cnt[e] > 0), fill2 = Object.keys(ELX).filter((e) => e1.lack.includes(e) && e2.cnt[e] > 0);
  const weakBoth = Object.keys(ELX).sort((a, b) => (e1.cnt[a] + e2.cnt[a]) - (e1.cnt[b] + e2.cnt[b]))[0];
  const word = { romance: '두 사람', friend: '두 친구', work: '두 동료' }[mode] || '두 사람';
  const blocks = [
    { type: 'cards', title: word + '의 일주 카드', items: [{ no: c1.no, label: '나 · ' + me.pillars.day.kor + '일주', text: c1.alias }, { no: c2.no, label: '상대 · ' + o.pillars.day.kor + '일주', text: c2.alias }] },
    bars ? Object.assign({}, bars, { title: '다섯 축 점수 · 합계 ' + bars.total + '점' }) : null,
    { type: 'list', title: '서로에게 어떤 사람일까', items: [
      { label: '나에게 상대는', text: `${heToMe} · ${(TEN_GOD_INFO[heToMe] || {}).easy || ''} 같은 사람이에요.` },
      { label: '상대에게 나는', text: `${meToHe} · ${(TEN_GOD_INFO[meToHe] || {}).easy || ''} 같은 사람이에요.` },
      { label: '두 사람의 바탕', text: `${J.wa(DAY[me.pillars.day.stem].img)} ${J.iga(DAY[o.pillars.day.stem].img)} 만나는 결이에요.` },
    ] },
    axes.length ? { type: 'list', title: '잘 맞는 점', items: axes.slice(0, 2).map((a) => ({ label: a.label + ' ' + a.score + '점', text: reason(a.label) || '서로의 결이 자연스럽게 이어져요.' })) } : null,
    axes.length ? { type: 'list', title: '서로 맞춰 갈 점', items: [{ label: axes[axes.length - 1].label + ' ' + axes[axes.length - 1].score + '점', text: (reason(axes[axes.length - 1].label) || '') + ' 다른 점은 틀린 게 아니라 서로를 넓혀 주는 자리예요.' }] } : null,
    { type: 'list', title: '오행으로 보면', items: [
      { label: '내가 채워 주는 것', text: fill.length ? `상대에게 적은 ${fill.join('·')} 기운을 내가 가지고 있어요.` : '서로 비슷한 기운을 나눠 가진 편이에요.' },
      { label: '상대가 채워 주는 것', text: fill2.length ? `나에게 적은 ${fill2.join('·')} 기운을 상대가 가지고 있어요.` : '상대는 내 기운을 더 또렷하게 해 주는 편이에요.' },
    ] },
    { type: 'list', title: '말 거는 법', items: [{ label: '상대에게는', text: TALK[grpOf(meToHe)] || TALK.식상 }, { label: '나에게는', text: TALK[grpOf(heToMe)] || TALK.식상 }] },
    { type: 'text', title: '함께하면 좋은 것', lines: [`둘 다 ${weakBoth} 기운이 적은 편이라 ${TOGETHER[weakBoth]}처럼 그 기운을 함께 채우는 시간이 좋아요.`, ...(base.blocks.find((b) => b.title === '작은 제안') || { lines: [] }).lines] },
  ].filter(Boolean);
  return wrap('compat_deep', [base.summary3[0], `나에게 상대는 ${(TEN_GOD_INFO[heToMe] || {}).easy || '든든한 기운'} 같은 사람이에요.`, `함께하면 좋은 것: ${TOGETHER[weakBoth]}.`],
    blocks, null, ['궁합 상세', { romance: '연인', friend: '친구', work: '동료' }[mode] || '연인', '상대 정보는 저장하지 않아요'], { mode });
}

/* ═════════ 대운·세운 상세 ═════════ */
function luckDeep(ctx) {
  const me = need(ctx);
  const L = menu('luck', { me });
  const tD = L.blocks.find((b) => b.type === 'timeline' && /대운/.test(b.title || '')), tS = L.blocks.find((b) => b.type === 'timeline' && /세운/.test(b.title || ''));
  const dae = tD ? tD.items : [], se = tS ? tS.items : [];
  const tgOf = (t) => Object.keys(TEN_GOD_INFO).find((k) => String(t).includes(TEN_GOD_INFO[k].easy)) || '';
  const ci = Math.max(0, dae.findIndex((x) => x.highlight));
  const cur = dae[ci], nxt = dae[ci + 1];
  const Y = new Date().getFullYear();
  const next3 = se.filter((x) => +x.label >= Y).slice(0, 3);
  const blocks = [];
  if (cur) {
    const kor = cur.text.split(' ')[0].replace(/\(.+\)/, '');
    let no = 0; try { no = cardOfPillar(kor).no; } catch (_) {}
    const items = [{ no, label: '지금 10년 · ' + cur.text.split(' · ')[0], text: cur.sub || '' }];
    if (nxt) { const k2 = nxt.text.split(' ')[0].replace(/\(.+\)/, ''); try { items.push({ no: cardOfPillar(k2).no, label: '다음 10년 · ' + nxt.text.split(' · ')[0], text: nxt.sub || '' }); } catch (_) {} }
    if (no) blocks.push({ type: 'cards', title: '지금과 다음 10년의 카드', items });
    blocks.push({ type: 'text', title: '지금 지나는 10년', lines: [`${cur.label} 무렵 시작한 ${cur.text.split(' · ')[0]} 대운이에요.`, DECADE[grpOf(tgOf(cur.text))] || '', relEasy(cur.note) || '내 사주와 크게 부딪히는 자리 없이 담백하게 흘러요.'].filter(Boolean) });
  }
  if (nxt) blocks.push({ type: 'text', title: '다음 10년 미리 보기', lines: [`${nxt.label}부터는 ${nxt.text.split(' · ')[0]} 대운으로 넘어가요.`, DECADE[grpOf(tgOf(nxt.text))] || '', '대운이 바뀌기 앞뒤 1~2년은 준비하는 마음으로 천천히 움직여요.'].filter(Boolean) });
  if (!dae.length) blocks.push({ type: 'text', title: '10년 흐름', lines: ['성별을 고르고 다시 펼치면 10년마다 바뀌는 대운 흐름을 함께 보여 줘요.'] });
  if (dae.length) blocks.push({ type: 'timeline', title: '여덟 기둥 한 줄씩', items: dae.map((x) => ({ label: x.label, text: x.text.split(' · ')[0], sub: x.sub, note: DECADE[grpOf(tgOf(x.text))] || '', highlight: x.highlight })) });
  if (next3.length) blocks.push({ type: 'timeline', title: '앞으로 3년', items: next3.map((x) => ({ label: x.label + '년', text: x.text, note: x.note || '' })) });
  const g = grpOf(tgOf(cur ? cur.text : ''));
  blocks.push({ type: 'list', title: '지금 할 일', items: [
    { label: '힘을 쓸 곳', text: { 비겁: '내 이름을 걸 일 하나를 정해 꾸준히 밀어 봐요.', 식상: '만들고 보여 줄 결과물 하나를 올해 안에 완성해 봐요.', 재성: '돈과 일의 흐름을 한 장에 정리하고 모으는 통장을 따로 만들어요.', 관성: '맡은 자리에서 약속을 지키는 것 자체가 가장 큰 투자예요.', 인성: '자격이나 공부 하나를 골라 끝까지 마쳐 봐요.' }[g] || '지금 하는 일을 한 단계만 더 깊게 해 봐요.' },
    { label: '아껴 둘 것', text: '10년 흐름은 천천히 바뀌어요. 한 해의 좋고 나쁨에 크게 흔들리지 않아도 돼요.' },
  ] });
  return wrap('luck_deep', [
    cur ? `지금은 ${cur.text.split(' · ')[0]} 대운, ${DECADE[g] ? DECADE[g].split('.')[0] + '.' : '흐름이 이어지는 10년이에요.'}` : L.summary3[0],
    nxt ? `${nxt.label}부터 ${nxt.text.split(' · ')[0]} 대운으로 넘어가요.` : L.summary3[1],
    next3[0] ? `${next3[0].label}년은 ${next3[0].text}의 해예요.` : L.summary3[2],
  ], blocks, { menu: 'year_deep', label: '연운 상세 보기' }, ['대운·세운 상세', '10년 · 1년'], {});
}

export const DETAIL = Object.freeze({ chart_deep: chartDeep, compat_deep: compatDeep, luck_deep: luckDeep });
export const DETAIL_NAME = Object.freeze({ chart_deep: '정통 사주 상세 풀이', compat_deep: '궁합 상세 풀이', luck_deep: '대운·세운 상세 풀이' });
export default { DETAIL, DETAIL_NAME };
