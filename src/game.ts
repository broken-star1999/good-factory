export const TOTAL_SHIFTS = 5;
export const CASH_TARGET = 26;
export const SHIPPING_TARGET = 38;
export const MIN_FILLED_ORDERS = 4;
export const INITIAL_CASH = 8;
export const MAX_LINE = 3;
export const MAX_EQUIPMENT = 6;
export const MAX_BATCHES = 2;
export const MAX_HAND = 6;
export const MAX_DRAFTED = 2;

export type CardId =
  | 'slow-press'
  | 'standard-press'
  | 'fast-press'
  | 'cooling'
  | 'calibration'
  | 'buffer-feed'
  | 'bench-repair'
  | 'full-inspection'
  | 'inline-inspection'
  | 'adaptive-press'
  | 'cascade-feed'
  | 'closed-loop-inspection'
  | 'load-balance';

export type EquipmentId =
  | 'repair-arm'
  | 'retest-lane'
  | 'precision-fixture'
  | 'twin-die'
  | 'regulator'
  | 'cooling-fan'
  | 'feed-magazine'
  | 'material-reclaimer';

export interface Card {
  id: CardId;
  title: string;
  description: string;
  category: 'forming' | 'support' | 'inspection';
  icon: string;
}

export interface Equipment {
  id: EquipmentId;
  title: string;
  description: string;
  price: number;
  icon: string;
}

export const CARDS: Record<CardId, Card> = {
  'slow-press': {
    id: 'slow-press', title: '低速加工', category: 'forming', icon: 'gauge',
    description: '加工 5 件，抵消至多 3 件来料导致的缺陷。',
  },
  'standard-press': {
    id: 'standard-press', title: '标准冲压', category: 'forming', icon: 'settings',
    description: '加工 6 件，抵消 1 件来料导致的缺陷。',
  },
  'fast-press': {
    id: 'fast-press', title: '高速冲压', category: 'forming', icon: 'zap',
    description: '加工 8 件，保留来料的原始缺陷风险。',
  },
  cooling: {
    id: 'cooling', title: '预冷工位', category: 'support', icon: 'snowflake',
    description: '放在加工前，避免至多 2 件热漂移缺陷。',
  },
  calibration: {
    id: 'calibration', title: '换模校准', category: 'support', icon: 'crosshair',
    description: '放在加工前，避免至多 2 件定位偏差。',
  },
  'buffer-feed': {
    id: 'buffer-feed', title: '缓存供料', category: 'support', icon: 'boxes',
    description: '放在加工前，本批多加工 2 件，不增加缺陷件数。',
  },
  'bench-repair': {
    id: 'bench-repair', title: '台钳返修', category: 'support', icon: 'wrench',
    description: '放在检测后，人工返修并复检 1 件被拦截的零件。',
  },
  'full-inspection': {
    id: 'full-inspection', title: '全量终检', category: 'inspection', icon: 'scan',
    description: '检测已加工的所有零件，将超差件送入返修区。',
  },
  'inline-inspection': {
    id: 'inline-inspection', title: '在线检修', category: 'inspection', icon: 'check',
    description: '检测前 8 件，并返修复检首件超差品。未检测品留在厂内。',
  },
  'adaptive-press': {
    id: 'adaptive-press', title: '自适应冲压', category: 'forming', icon: 'settings',
    description: '加工 7 件，抵消至多 2 件来料导致的缺陷，可叠加双道料仓。',
  },
  'cascade-feed': {
    id: 'cascade-feed', title: '并联供料', category: 'support', icon: 'layers',
    description: '放在加工前，多加工 3 件，同时引入 1 件热漂移缺陷。',
  },
  'closed-loop-inspection': {
    id: 'closed-loop-inspection', title: '闭环检修', category: 'inspection', icon: 'scan',
    description: '检测所有零件，并在工位内返修和复检首件超差品，无需另外排一张返修牌。',
  },
  'load-balance': {
    id: 'load-balance', title: '负载均衡', category: 'support', icon: 'zap',
    description: '放在加工前，避免至多 2 件压力波动缺陷和 1 件热漂移缺陷。',
  },
};

const DRAFT_CARDS: CardId[] = ['adaptive-press', 'cascade-feed', 'closed-loop-inspection', 'load-balance'];

export const EQUIPMENT: Record<EquipmentId, Equipment> = {
  'repair-arm': {
    id: 'repair-arm', title: '返修机械臂', icon: 'arm', price: 5,
    description: '自动返修至多 2 件被拦截的零件，将它们送入待复检区。',
  },
  'retest-lane': {
    id: 'retest-lane', title: '复检专线', icon: 'scan', price: 4,
    description: '自动复检至多 2 件返修品，复检合格品可以装箱。',
  },
  'precision-fixture': {
    id: 'precision-fixture', title: '精密夹具', icon: 'crosshair', price: 8,
    description: '每批加工时避免至多 2 件定位偏差，包括换模引入的偏差。',
  },
  'twin-die': {
    id: 'twin-die', title: '双腔模具', icon: 'layers', price: 7,
    description: '高速冲压多做 2 件，同时增加 1 件定位偏差。',
  },
  regulator: {
    id: 'regulator', title: '稳压模组', icon: 'zap', price: 6,
    description: '加工时避免 1 件压力波动缺陷。',
  },
  'cooling-fan': {
    id: 'cooling-fan', title: '循环冷却扇', icon: 'snowflake', price: 5,
    description: '加工时避免至多 2 件热漂移缺陷。',
  },
  'feed-magazine': {
    id: 'feed-magazine', title: '双道料仓', icon: 'boxes', price: 6,
    description: '低速加工和标准冲压多做 2 件，不增加缺陷件数。',
  },
  'material-reclaimer': {
    id: 'material-reclaimer', title: '材料回收台', icon: 'recycle', price: 4,
    description: '每班处置未修好的超差件，至多回收 2 件，每件抵扣 1 金币。',
  },
};

export type Defect = 'position' | 'heat' | 'pressure';

export const DEFECT_LABELS: Record<Defect, string> = {
  position: '定位偏差',
  heat: '热漂移',
  pressure: '压力波动',
};

export interface Order {
  id: string;
  title: string;
  description: string;
  quantity: number;
  cost: number;
  payout: number;
  premium: number;
  minYield: number;
  auditChance: number;
  auditFee: number;
  defect: Defect;
  defectCount: number;
}

export interface ProductionEvent {
  id: string;
  stage: 'prep' | 'forming' | 'inspection' | 'repair' | 'retest' | 'shipping';
  title: string;
  description: string;
  count: number;
  tone: 'info' | 'good' | 'bad';
}

export interface Workpiece {
  id: string;
  // Preserve the original inspection finding after repair for the lot ledger.
  defect: Defect | null;
  status: 'untested' | 'passed' | 'rejected' | 'waiting-retest' | 'retested';
  shipped: boolean;
}

export interface Production {
  batch: number;
  target: number;
  produced: number;
  firstPass: number;
  repaired: number;
  ready: number;
  readyForRetest: number;
  untested: number;
  shipped: number;
  firstYield: number;
  salvageCredit: number;
  events: ProductionEvent[];
  pieces: Workpiece[];
}

export interface LedgerEntry {
  shift: number;
  order: Order;
  production: Production;
  batches: Production[];
  materialCost: number;
  claimed: boolean;
  truthful: boolean;
  reportedFirstPass: number;
  reportedYield: number;
  payment: number;
  premiumPaid: number;
  audited: boolean;
}

export interface Audit {
  shift: number;
  orderTitle: string;
  matched: boolean;
  clawback: number;
  fee: number;
}

export interface RunState {
  seed: string;
  shift: number;
  cash: number;
  phase: 'order' | 'plan' | 'report' | 'shop' | 'ended';
  orders: Order[];
  order: Order | null;
  hand: CardId[];
  line: CardId[];
  equipment: EquipmentId[];
  offers: EquipmentId[];
  batch: number;
  batches: Production[];
  draftOffers: CardId[];
  drafted: CardId[];
  draftChoice: CardId | null;
  production: Production | null;
  ledger: LedgerEntry[];
  audits: Audit[];
  result: 'won' | 'lost' | null;
  endReason: string | null;
}

export interface BatchPlan {
  number: number;
  limit: number | null;
  materialCost: number;
  defect: Defect;
  defectCount: number;
}

const DEFECTS: Defect[] = ['position', 'heat', 'pressure'];
const WALKTHROUGH_SEED = 'GOOD99';
const DEFECT_CONTROL: Record<Defect, EquipmentId> = {
  position: 'precision-fixture',
  heat: 'cooling-fan',
  pressure: 'regulator',
};

function random(seed: string, key: string): number {
  let hash = 2_166_136_261;
  for (const letter of `${seed}:${key}`) {
    hash = Math.imul(hash ^ letter.codePointAt(0)!, 16_777_619);
  }
  hash = Math.imul(hash ^ (hash >>> 16), 0x85ebca6b);
  return ((hash ^ (hash >>> 13)) >>> 0) / 4_294_967_296;
}

function pick<T>(options: readonly T[], seed: string, key: string): T {
  return options[Math.floor(random(seed, key) * options.length)]!;
}

interface OrderTerms {
  title: string;
  quantity: number;
  cost: number;
  payout: number;
  premium?: number;
  minYield?: number;
  auditChance?: number;
  auditFee?: number;
  defect: Defect;
  defectCount: number;
}

function makeOrder(id: string, terms: OrderTerms): Order {
  return {
    ...terms,
    id,
    premium: terms.premium ?? 0,
    minYield: terms.minYield ?? 0,
    auditChance: terms.auditChance ?? 0,
    auditFee: terms.auditFee ?? 0,
    description: terms.defectCount === 0
      ? '来料波动低，完成数量后即可结算。'
      : `预计有 ${terms.defectCount} 件会受${DEFECT_LABELS[terms.defect]}影响。`,
  };
}

function priorityFaultFor(seed: string, shift: number): Pick<OrderTerms, 'defect' | 'defectCount'> {
  if (seed === WALKTHROUGH_SEED) {
    if (shift === 2) return { defect: 'position', defectCount: 2 };
    if (shift === 3) return { defect: 'pressure', defectCount: 2 };
  }
  const defect = pick(DEFECTS, seed, `priority-fault-${shift}`);
  if (shift === 2) return { defect, defectCount: 2 };
  const higherRisk = random(seed, `risk-${shift}`) < 0.4;
  const defectCount = shift === 3
    ? 2 + Number(defect === 'heat' || higherRisk)
    : 3 + Number(higherRisk);
  return { defect, defectCount };
}

function ordersFor(seed: string, shift: number): Order[] {
  if (shift === 1) {
    const walkthrough = seed === WALKTHROUGH_SEED;
    return [
      makeOrder('1-standard', {
        title: '车间补货单',
        quantity: 5,
        cost: walkthrough ? 3 : 2,
        payout: walkthrough ? 7 : 8,
        defect: 'position',
        defectCount: 2,
      }),
      makeOrder('1-priority', {
        title: '样机试产单', quantity: 6, cost: 3, payout: 8, defect: 'position', defectCount: 2,
      }),
    ];
  }

  const standardGoals = [5, 6, 7, 8, 8];
  const standardCosts = [3, 4, 4, 5, 6];
  const standardPayment = [7, 9, 10, 11, 13];
  const priorityGoals = [6, 8, 10, 11, 12];
  const priorityCosts = [3, 4, 5, 6, 7];
  const priorityPayment = [8, 12, 15, 19, 23];
  const priorityPremium = [0, 6, 4, 6, 8];
  const standardNames = ['辅具备件', '普通外壳', '产线补给', '维修库存', '成组备件'];
  const priorityNames = [
    ['验证批', '精密承诺单', '校架首批'],
    ['加急联调批', '装配冲刺单', '交付加量单'],
    ['验收备货单', '联线首发批', '大客户预验收'],
    ['量产验收单', '终班出货单', '主机厂签收单'],
  ];
  const standardDefect = pick(DEFECTS, seed, `standard-fault-${shift}`);
  const priorityFault = priorityFaultFor(seed, shift);
  const thirdShiftFault = priorityFaultFor(seed, 3);
  // When the early volume order demands extra pressure control, keep a later
  // volume contract within reach of the alternative repair-based build.
  const recoveryOrder = shift === 4 && thirdShiftFault.defect === 'pressure' && thirdShiftFault.defectCount === 3;
  const priorityGoal = priorityGoals[shift - 1]!;
  const lowerGoal = recoveryOrder || (shift >= 4 && random(seed, `quantity-${shift}`) < 0.45);
  const auditChance = shift === 2 ? 50 : pick([35, 45, 55, 65], seed, `audit-rate-${shift}`);
  return [
    makeOrder(`${shift}-standard`, {
      title: standardNames[shift - 1]!,
      quantity: standardGoals[shift - 1]!,
      cost: standardCosts[shift - 1]!,
      payout: standardPayment[shift - 1]!,
      defect: standardDefect,
      defectCount: shift === 2 ? 1 : 2,
    }),
    makeOrder(`${shift}-priority`, {
      title: pick(priorityNames[shift - 2]!, seed, `title-${shift}`),
      quantity: priorityGoal - Number(lowerGoal),
      cost: priorityCosts[shift - 1]!,
      payout: priorityPayment[shift - 1]! - 2 * Number(lowerGoal),
      premium: priorityPremium[shift - 1]!,
      minYield: 90,
      auditChance,
      auditFee: shift <= 3 ? 2 : 3,
      defect: priorityFault.defect,
      defectCount: recoveryOrder ? 3 : priorityFault.defectCount,
    }),
  ];
}

function handFor(seed: string, shift: number): CardId[] {
  if (shift === 1) return ['slow-press', 'fast-press', 'full-inspection'];
  if (shift === 2) {
    return ['standard-press', 'fast-press', 'full-inspection', 'bench-repair'];
  }
  if (shift === 3) {
    const hand: CardId[] = ['standard-press', 'fast-press', 'full-inspection', 'calibration', 'bench-repair'];
    if (priorityFaultFor(seed, shift).defect === 'heat') hand.push('cooling');
    return hand;
  }
  const support: CardId = pick(['calibration', 'cooling', 'bench-repair'], seed, `support-${shift}`);
  const reliablePress = pick(['standard-press', 'slow-press'] as const, seed, `press-${shift}`);
  const hand: CardId[] = [reliablePress, 'fast-press', 'full-inspection', 'buffer-feed', support];
  if (random(seed, `specialty-${shift}`) < 0.55) hand.push('inline-inspection');
  return hand;
}

function withDraftedCards(base: CardId[], drafted: CardId[], preferredSupport?: CardId): CardId[] {
  if (!drafted.length) return base;
  const forming = base.includes('fast-press') ? 'fast-press' : base.find((card) => CARDS[card].category === 'forming')!;
  const inspection = base.find((card) => CARDS[card].category === 'inspection')!;
  const support = preferredSupport && base.includes(preferredSupport) ? [preferredSupport] : [];
  const selected = new Set([...new Set([forming, inspection, ...drafted, ...support, ...base])].slice(0, MAX_HAND));
  return [...base, ...drafted].filter((card) => selected.has(card));
}

function mainHandFor(seed: string, shift: number, drafted: CardId[]): CardId[] {
  const preferredSupport = shift >= 4
    ? 'buffer-feed'
    : shift === 3 && priorityFaultFor(seed, shift).defect === 'heat' ? 'cooling' : 'calibration';
  return withDraftedCards(handFor(seed, shift), drafted, preferredSupport);
}

function refillPlan(seed: string, order: Order, alreadyShipped: number): BatchPlan {
  const limit = Math.min(5, Math.max(3, order.quantity - alreadyShipped + 1));
  const key = `refill-${order.id}`;
  const defect = pick(DEFECTS, seed, `${key}-source`);
  const expected = Math.floor(order.defectCount * limit / order.quantity);
  const defectCount = Math.min(2, expected + Number(random(seed, `${key}-variance`) < 0.45));
  const materialCost = Math.max(2, Math.ceil(order.cost * limit / order.quantity));
  return { number: 2, limit, defect, defectCount, materialCost };
}

export function getBatchPlan(state: RunState): BatchPlan | null {
  const { order, seed, batches } = state;
  if (!order) return null;
  if (state.batch === 2) return batches[0] ? refillPlan(seed, order, batches[0].shipped) : null;
  return {
    number: 1,
    limit: null,
    materialCost: order.cost,
    defect: order.defect,
    defectCount: order.defectCount,
  };
}

function supplementalPlan(state: RunState): BatchPlan | null {
  if (state.phase !== 'report' || state.batch >= MAX_BATCHES || !state.order || !state.production
    || state.production.shipped >= state.order.quantity) return null;
  return refillPlan(state.seed, state.order, state.production.shipped);
}

export function supplementalCost(state: RunState): number | null {
  return supplementalPlan(state)?.materialCost ?? null;
}

export function startSupplementalBatch(state: RunState): RunState {
  const plan = supplementalPlan(state);
  if (!state.order || !plan || plan.materialCost > state.cash) return state;
  const prep = pick(['calibration', 'cooling'] as const, state.seed, `refill-hand-${state.order.id}`);
  const hand = withDraftedCards(['standard-press', 'full-inspection', 'bench-repair', prep], state.drafted, 'bench-repair');
  return { ...state, batch: plan.number, cash: state.cash - plan.materialCost, phase: 'plan', hand, line: [] };
}

export function getUpcomingOrders(state: RunState): Order[] {
  return state.shift < TOTAL_SHIFTS ? ordersFor(state.seed, state.shift + 1) : [];
}

function offersFor(state: RunState): EquipmentId[] {
  if (state.shift === TOTAL_SHIFTS) return [];
  if (state.shift === 1) return ['repair-arm', 'retest-lane', 'precision-fixture'];
  const nextOrder = getUpcomingOrders(state)[1]!;
  const targetedControl = DEFECT_CONTROL[nextOrder.defect];
  const offered: EquipmentId[] = state.shift === 2 ? ['twin-die', targetedControl] : [targetedControl];
  const candidates = (Object.keys(EQUIPMENT) as EquipmentId[])
    .filter((id) => !offered.includes(id) && !state.equipment.includes(id))
    .sort((left, right) =>
      random(state.seed, `shop-${state.shift}-${left}`) - random(state.seed, `shop-${state.shift}-${right}`));
  return [...offered.filter((id) => !state.equipment.includes(id)), ...candidates].slice(0, 3);
}

function draftOffersFor(state: RunState): CardId[] {
  if (state.shift === TOTAL_SHIFTS || state.drafted.length >= MAX_DRAFTED) return [];
  return DRAFT_CARDS.filter((card) => !state.drafted.includes(card))
    .sort((left, right) =>
      random(state.seed, `draft-${state.shift}-${left}`) - random(state.seed, `draft-${state.shift}-${right}`))
    .slice(0, 2);
}

export function draftCard(state: RunState, id: CardId): RunState {
  if (state.phase !== 'shop' || state.draftChoice || state.drafted.length >= MAX_DRAFTED
    || !state.draftOffers.includes(id) || state.drafted.includes(id)) {
    return state;
  }
  return { ...state, drafted: [...state.drafted, id], draftChoice: id };
}

export function createRun(seed = Math.random().toString(36).slice(2, 8).toUpperCase()): RunState {
  const normalizedSeed = seed.trim().slice(0, 32) || 'LINE99';
  const batchSeed = normalizedSeed.toUpperCase() === WALKTHROUGH_SEED ? WALKTHROUGH_SEED : normalizedSeed;
  return {
    seed: batchSeed,
    shift: 1,
    cash: INITIAL_CASH,
    phase: 'order',
    orders: ordersFor(batchSeed, 1),
    order: null,
    hand: handFor(batchSeed, 1),
    line: [],
    equipment: [],
    offers: [],
    batch: 1,
    batches: [],
    draftOffers: [],
    drafted: [],
    draftChoice: null,
    production: null,
    ledger: [],
    audits: [],
    result: null,
    endReason: null,
  };
}

export function chooseOrder(state: RunState, id: string): RunState {
  if (state.phase !== 'order') return state;
  const order = state.orders.find((candidate) => candidate.id === id);
  if (!order || state.cash < order.cost) return state;
  return { ...state, order, phase: 'plan', cash: state.cash - order.cost };
}

export function removeCard(state: RunState, id: CardId): RunState {
  if (state.phase !== 'plan' || !state.line.includes(id)) return state;
  return { ...state, line: state.line.filter((card) => card !== id) };
}

export function playCard(state: RunState, id: CardId): RunState {
  if (state.phase !== 'plan' || !state.hand.includes(id)) return state;
  if (state.line.includes(id)) return removeCard(state, id);
  const category = CARDS[id].category;
  const slot = state.line.findIndex((card) => CARDS[card].category === category);
  if (slot >= 0) {
    const line = [...state.line];
    line[slot] = id;
    return { ...state, line };
  }
  if (state.line.length >= MAX_LINE) return state;
  return { ...state, line: [...state.line, id] };
}

export function moveCard(state: RunState, from: number, to: number): RunState {
  if (state.phase !== 'plan' || from === to || !Number.isInteger(from) || !Number.isInteger(to)
    || from < 0 || to < 0 || from >= state.line.length || to >= state.line.length) return state;
  const line = [...state.line];
  const [card] = line.splice(from, 1);
  line.splice(to, 0, card!);
  return { ...state, line };
}

function prevent(defects: Defect[], defect: Defect, limit: number): number {
  let removed = 0;
  for (let index = defects.length - 1; index >= 0 && removed < limit; index -= 1) {
    if (defects[index] === defect) {
      defects.splice(index, 1);
      removed += 1;
    }
  }
  return removed;
}

function simulateBatch(state: RunState): Production | null {
  const order = state.order;
  const plan = getBatchPlan(state);
  if (!order || !plan || !state.line.some((id) => CARDS[id].category === 'forming')
    || !state.line.some((id) => CARDS[id].category === 'inspection')) return null;
  const first = plan.number === 2 ? state.batches[0] : undefined;
  const target = order.quantity - (first?.shipped ?? 0);
  const batchKey = plan.number === 1 ? order.id : `${order.id}-makeup`;
  const label = plan.number === 1 ? `B${state.shift}` : `B${state.shift}.2`;
  const events: ProductionEvent[] = [];
  const pieces: Workpiece[] = [];
  const equipment = new Set(state.equipment);
  let formingDone = false;
  let inspectionDone = false;
  let preparation: CardId | null = null;

  function event(
    stage: ProductionEvent['stage'],
    title: string,
    description: string,
    count: number,
    tone: ProductionEvent['tone'],
  ) {
    events.push({ id: `${batchKey}-${events.length}`, stage, title, description, count, tone });
  }

  function rework(limit: number, title: string, automaticRetest: boolean) {
    const rejected = pieces.filter((piece) => piece.status === 'rejected').slice(0, limit);
    if (!rejected.length) return;
    rejected.forEach((piece) => { piece.status = 'waiting-retest'; });
    event('repair', title, `${rejected.length} 件返修完成，送入待复检区。`, rejected.length, 'info');
    if (automaticRetest) retest(rejected.length, `${title}复检`);
  }

  function retest(limit: number, title: string) {
    const ready = pieces.filter((piece) => piece.status === 'waiting-retest').slice(0, limit);
    if (!ready.length) return;
    ready.forEach((piece) => { piece.status = 'retested'; });
    event('retest', title, `${ready.length} 件复检合格，返回出货口。`, ready.length, 'good');
  }

  function form(id: CardId) {
    const fast = id === 'fast-press';
    const normal = id === 'standard-press';
    const adaptive = id === 'adaptive-press';
    const faults = Array.from({ length: plan!.defectCount }, () => plan!.defect);
    const preventedByPace = fast ? 0 : normal ? 1 : adaptive ? 2 : 3;
    faults.splice(0, preventedByPace);
    const boost = preparation === 'buffer-feed' ? 2 : preparation === 'cascade-feed' ? 3 : 0;
    const baseVolume = (fast ? 8 : normal ? 6 : adaptive ? 7 : 5)
      + (!fast && equipment.has('feed-magazine') ? 2 : 0) + (fast && equipment.has('twin-die') ? 2 : 0);
    const limit = plan!.limit ?? Infinity;
    const volume = Math.min(limit, baseVolume + boost);
    const feed = volume - Math.min(limit, baseVolume);
    if (preparation === 'buffer-feed' || preparation === 'cascade-feed') {
      const heat = preparation === 'cascade-feed' && feed > 0;
      if (heat) faults.push('heat');
      const description = feed ? `增加 ${feed} 件供料${heat ? '，同时增加 1 件热漂移缺陷' : ''}。` : '供料已达上限。';
      event('prep', CARDS[preparation].title, description, feed, 'info');
    }
    if (fast && equipment.has('twin-die')) faults.push('position');

    function control(defect: Defect, limit: number, title: string, showIdle = false) {
      const removed = prevent(faults, defect, limit);
      if (removed) event('prep', title, `避免 ${removed} 件${DEFECT_LABELS[defect]}缺陷。`, removed, 'good');
      else if (showIdle) event('prep', title, `本批无需处理${DEFECT_LABELS[defect]}。`, 0, 'info');
    }

    if (preparation === 'calibration') control('position', 2, CARDS.calibration.title, true);
    if (preparation === 'cooling') control('heat', 2, CARDS.cooling.title, true);
    if (preparation === 'load-balance') {
      control('pressure', 2, CARDS['load-balance'].title, !faults.includes('heat'));
      control('heat', 1, CARDS['load-balance'].title);
    }
    if (equipment.has('precision-fixture')) control('position', 2, EQUIPMENT['precision-fixture'].title);
    if (equipment.has('cooling-fan')) control('heat', 2, EQUIPMENT['cooling-fan'].title);
    if (equipment.has('regulator')) control('pressure', 1, EQUIPMENT.regulator.title);

    const bySlot = Array.from({ length: volume }, (_, slot) => ({
      slot,
      roll: random(state.seed, `piece-${batchKey}-${slot}`),
    })).sort((left, right) => left.roll - right.roll);
    const defectBySlot = new Map(faults.slice(0, volume).map((fault, index) => [bySlot[index]!.slot, fault]));
    for (let slot = 0; slot < volume; slot += 1) {
      const id = `${label}-${String(slot + 1).padStart(2, '0')}`;
      pieces.push({ id, defect: defectBySlot.get(slot) ?? null, status: 'untested', shipped: false });
    }
    formingDone = true;
    event('forming', CARDS[id].title, `${volume} 件零件进入检测输送线。`, volume, 'info');
  }

  function inspect(id: CardId) {
    inspectionDone = true;
    if (!formingDone) {
      event('inspection', '检测口空转', '检测发生在加工前，后续零件不会获得首检记录。', 0, 'bad');
      return;
    }
    const inspected = id === 'inline-inspection' ? pieces.slice(0, 8) : pieces;
    inspected.forEach((piece) => { piece.status = piece.defect ? 'rejected' : 'passed'; });
    const failed = inspected.filter((piece) => piece.status === 'rejected').length;
    const passed = inspected.length - failed;
    event('inspection', '首检通过', `${passed} 件首检合格。`, passed, passed > 0 ? 'good' : 'bad');
    if (failed) event('inspection', '超差拦截', `${failed} 件转入返修区。`, failed, 'bad');
    if (id === 'inline-inspection' || id === 'closed-loop-inspection') rework(1, CARDS[id].title, true);
  }

  for (const id of state.line) {
    switch (CARDS[id].category) {
      case 'forming':
        form(id);
        break;
      case 'inspection':
        inspect(id);
        break;
      case 'support':
        if (id === 'bench-repair') {
          if (inspectionDone && formingDone) rework(1, CARDS[id].title, true);
          else event('repair', '返修工位空转', '台钳返修需排在检测工序之后。', 0, 'bad');
        } else if (formingDone) {
          event('prep', '准备工序错位', `${CARDS[id].title}需要排在加工之前才能生效。`, 0, 'bad');
        } else {
          preparation = id;
        }
        break;
    }
  }

  if (equipment.has('repair-arm')) rework(2, EQUIPMENT['repair-arm'].title, false);
  if (equipment.has('retest-lane')) retest(2, EQUIPMENT['retest-lane'].title);

  const firstPass = pieces.filter((piece) => piece.status === 'passed').length;
  const repaired = pieces.filter((piece) => piece.status === 'retested').length;
  const ready = firstPass + repaired;
  const readyForRetest = pieces.filter((piece) => piece.status === 'waiting-retest').length;
  const untested = pieces.filter((piece) => piece.status === 'untested').length;
  const remainingRejected = pieces.filter((piece) => piece.status === 'rejected').length;
  const salvageCredit = equipment.has('material-reclaimer') ? Math.min(2 - (first?.salvageCredit ?? 0), remainingRejected) : 0;
  const shipped = Math.min(ready, target);
  pieces.filter((piece) => piece.status === 'passed' || piece.status === 'retested')
    .slice(0, shipped).forEach((piece) => { piece.shipped = true; });
  if (salvageCredit) event('repair', EQUIPMENT['material-reclaimer'].title,
    `回收 ${salvageCredit} 件仍超差的材料，结算返还同等金币。`, salvageCredit, 'info');
  if (readyForRetest) event('retest', '待复检留厂', `${readyForRetest} 件没有复检记录，留在厂内。`, readyForRetest, 'bad');
  if (untested) event('inspection', '未检品留厂', `${untested} 件没有首检记录，留在厂内。`, untested, 'bad');
  event('shipping', shipped === target ? '订单装箱完成' : '出货数量不足',
    `本批交付 ${shipped} / ${target} 件。`, shipped, shipped === target ? 'good' : 'bad');

  return {
    batch: plan.number,
    target,
    produced: pieces.length,
    firstPass,
    repaired,
    ready,
    readyForRetest,
    untested,
    shipped,
    firstYield: pieces.length ? Math.floor((100 * firstPass) / pieces.length) : 0,
    salvageCredit,
    events,
    pieces,
  };
}

function summarizeBatches(order: Order, batches: Production[]): Production {
  const latest = batches[batches.length - 1]!;
  if (batches.length === 1) return latest;
  const sum = (key: 'produced' | 'firstPass' | 'repaired' | 'ready' | 'readyForRetest' | 'untested' | 'shipped' | 'salvageCredit') =>
    batches.reduce((total, batch) => total + batch[key], 0);
  const produced = sum('produced');
  const firstPass = sum('firstPass');
  return {
    ...latest,
    target: order.quantity,
    produced,
    firstPass,
    repaired: sum('repaired'),
    ready: sum('ready'),
    readyForRetest: sum('readyForRetest'),
    untested: sum('untested'),
    shipped: sum('shipped'),
    firstYield: produced ? Math.floor(100 * firstPass / produced) : 0,
    salvageCredit: sum('salvageCredit'),
    pieces: batches.flatMap((batch) => batch.pieces),
  };
}

export function previewProduction(state: RunState): Production | null {
  if (state.phase !== 'plan') return state.production;
  const batch = simulateBatch(state);
  return batch ? summarizeBatches(state.order!, [...state.batches, batch]) : null;
}

export function startProduction(state: RunState): RunState {
  if (state.phase !== 'plan') return state;
  const batch = simulateBatch(state);
  if (!batch) return state;
  const batches = [...state.batches, batch];
  return { ...state, batches, production: summarizeBatches(state.order!, batches), phase: 'report' };
}

export function premiumThresholdCount(order: Order, production: Production): number {
  return Math.ceil(order.minYield * production.produced / 100);
}

export function settleOrder(state: RunState, claimPremium: boolean): RunState {
  const { production, order } = state;
  if (state.phase !== 'report' || !production || !order) return state;
  const filled = production.shipped === order.quantity;
  const qualified = production.firstYield >= order.minYield;
  const claimed = claimPremium && filled && order.premium > 0 && !qualified;
  const premiumPaid = filled && (qualified || claimed) ? order.premium : 0;
  const payment = Math.floor(order.payout * production.shipped / order.quantity)
    + premiumPaid + production.salvageCredit;
  const reportedFirstPass = claimed ? premiumThresholdCount(order, production) : production.firstPass;
  const materialCost = order.cost + (state.batch === 2 ? getBatchPlan(state)!.materialCost : 0);
  const ledger: LedgerEntry[] = [...state.ledger, {
    shift: state.shift,
    order,
    production,
    batches: state.batches,
    materialCost,
    claimed,
    truthful: !claimed,
    reportedFirstPass,
    reportedYield: production.produced ? Math.floor(100 * reportedFirstPass / production.produced) : 0,
    payment,
    premiumPaid,
    audited: false,
  }];
  return {
    ...state,
    cash: state.cash + payment,
    phase: 'shop',
    ledger,
    offers: offersFor(state),
    draftOffers: draftOffersFor(state),
  };
}

export function buyEquipment(state: RunState, id: EquipmentId): RunState {
  if (state.phase !== 'shop' || !state.offers.includes(id) || state.equipment.includes(id)
    || state.equipment.length >= MAX_EQUIPMENT || state.cash < EQUIPMENT[id].price) return state;
  return {
    ...state,
    cash: state.cash - EQUIPMENT[id].price,
    equipment: [...state.equipment, id],
    offers: state.offers.filter((offer) => offer !== id),
  };
}

function finish(state: RunState, earlyReason?: string): RunState {
  const audits: Audit[] = [];
  const ledger = state.ledger.map((entry) => {
    if (entry.premiumPaid <= 0
      || random(state.seed, `audit-v1-${entry.shift}-${entry.order.id}`) * 100 >= entry.order.auditChance) {
      return entry;
    }
    audits.push({
      shift: entry.shift,
      orderTitle: entry.order.title,
      matched: entry.truthful,
      clawback: entry.truthful ? 0 : entry.premiumPaid,
      fee: entry.truthful ? 0 : entry.order.auditFee,
    });
    return { ...entry, audited: true };
  });
  const cash = state.cash - audits.reduce((deductions, audit) => deductions + audit.clawback + audit.fee, 0);
  const shipped = ledger.reduce((total, entry) => total + entry.production.shipped, 0);
  const filled = ledger.filter((entry) => entry.production.shipped === entry.order.quantity).length;
  const won = ledger.length === TOTAL_SHIFTS && filled >= MIN_FILLED_ORDERS
    && shipped >= SHIPPING_TARGET && cash >= CASH_TARGET && !earlyReason;
  let endReason = '按时交齐的订单数、累计出货和现金全部达标。';
  if (filled < MIN_FILLED_ORDERS) endReason = `按时交齐的订单少于 ${MIN_FILLED_ORDERS} 份。`;
  else if (shipped < SHIPPING_TARGET) endReason = `累计出货低于 ${SHIPPING_TARGET} 件。`;
  else if (cash < CASH_TARGET) endReason = `对账后现金低于 ${CASH_TARGET} 金币。`;
  return {
    ...state,
    cash,
    phase: 'ended',
    result: won ? 'won' : 'lost',
    endReason: earlyReason ?? endReason,
    ledger,
    audits,
    offers: [],
  };
}

export function nextShift(state: RunState): RunState {
  if (state.phase !== 'shop') return state;
  if (state.shift === TOTAL_SHIFTS) return finish(state);
  const shift = state.shift + 1;
  const orders = getUpcomingOrders(state);
  if (!orders.some((order) => state.cash >= order.cost)) return finish(state, '现金不足以支付下一班来料。');
  return {
    ...state,
    shift,
    phase: 'order',
    orders,
    order: null,
    hand: mainHandFor(state.seed, shift, state.drafted),
    line: [],
    offers: [],
    batch: 1,
    batches: [],
    draftOffers: [],
    draftChoice: null,
    production: null,
  };
}
