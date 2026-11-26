import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  Activity, BookOpen, Boxes, Check, ChevronDown, ClipboardCheck, ClipboardList, Coins, Factory,
  Flag, Gauge, History, PackagePlus, Play, Plus, RotateCcw, ScanLine, ShieldCheck, ShoppingBag,
  SkipForward, TriangleAlert, Trophy, Volume2, VolumeX, Wrench, X,
} from 'lucide-react'
import {
  buyEquipment, CARDS, CASH_TARGET, chooseOrder, createRun, draftCard, EQUIPMENT, getBatchPlan,
  getUpcomingOrders, MAX_DRAFTED, MAX_EQUIPMENT, MAX_LINE, MIN_FILLED_ORDERS, moveCard, nextShift,
  playCard, premiumThresholdCount, previewProduction, removeCard, settleOrder, SHIPPING_TARGET,
  startProduction, startSupplementalBatch, supplementalCost, TOTAL_SHIFTS,
} from './game'
import type { CardId, Defect, EquipmentId, Order, Production, ProductionEvent, RunState } from './game'
import { FactoryStage } from './FactoryStage'
import { DraftChoice, ShiftRibbon } from './ShiftRibbon'
import {
  AssetIcon, Brand, CARD_DRAG_TYPE, Catalog, DEFECTS, HandCard, Ledger, Modal, OrderFacts, Rules, StageIcon,
} from './panels'
import { loadOptions, loadRun, playTone, saveOptions, saveRun } from './session'
import type { ToneKind } from './session'
import { DisplayShell, FullscreenButton, scrollDisplayToTop } from './display'

type ModalType = 'rules' | 'ledger' | 'catalog' | 'equipment' | 'contract' | 'reset' | 'declaration'
type FactoryStation = 'intake' | 'process' | 'inspection' | 'repair' | 'shipping'

const stations: Record<ProductionEvent['stage'], FactoryStation> = {
  prep: 'intake', forming: 'process', inspection: 'inspection',
  repair: 'repair', retest: 'repair', shipping: 'shipping',
}

const phaseNames = {
  order: '选择订单', plan: '布置产线', report: '交付申报', shop: '设备商店', ended: '本局结算',
} as const

const workpieceStatus = {
  passed: '首检合格', retested: '返修复检合格', 'waiting-retest': '待复检', untested: '待检', rejected: '首检超差',
} as const

const coverImage = document.querySelector<HTMLMetaElement>('meta[name="game-cover"]')?.content
  || import.meta.env.BASE_URL + 'factory-cover.webp'

function incomingRisk(order: Order) {
  if (order.defectCount === 0) return '来料稳定。'
  const intensity = order.defectCount >= 3 ? '偏高' : '可控'
  return '注意' + DEFECTS[order.defect] + '，来料风险' + intensity + '。'
}

function Stat({ icon, label, value }: { icon: React.ReactNode; label: string; value: React.ReactNode }) {
  return <div className="stat"><span className="stat-icon">{icon}</span><div><small>{label}</small><strong>{value}</strong></div></div>
}

function Cover({ run, best, start, resume, showRules, seed, setSeed }: {
  run: RunState | null; best: number; start: () => void; resume: () => void; showRules: () => void
  seed: string; setSeed: (value: string) => void
}) {
  const canResume = run !== null && run.phase !== 'ended'
  return <main className="cover site-width">
    <div className="cover-paper">
      <div className="cover-art" aria-hidden="true">
        <FactoryStage phase="idle" variant="title" />
        <img className="cover-image" src={coverImage} alt="" onError={event => { event.currentTarget.hidden = true }} />
      </div>
      <div className="cover-copy">
        <div className="cover-category"><Factory size={15} /> 工厂卡牌肉鸽</div>
        <h1><span>良率</span><em>99<span>%</span></em></h1>
        <div className="cover-english">GOOD FACTORY</div>
        <p>把手里的牌装上流水线。<br />五个班次，做出一间能交货的工厂。</p>
        <div className="cover-actions">
          {canResume ? <>
            <button className="button primary cover-start" onClick={resume}><Play size={19} fill="currentColor" /> 继续第 {run.shift} 班</button>
            <button className="button quiet" onClick={start}><RotateCcw size={16} /> 新开一局</button>
          </> : <>
            <button className="button primary cover-start" onClick={start}><Play size={19} fill="currentColor" /> 开始生产</button>
            <button className="button quiet" onClick={showRules}><BookOpen size={17} /> 玩法说明</button>
          </>}
        </div>
        <details className="seed-control">
          <summary><ChevronDown size={14} /> 指定种子</summary>
          <label><span>种子</span><input value={seed} onChange={event => setSeed(event.target.value)} placeholder="留空随机生成" maxLength={32} /></label>
          <button type="button" className="seed-preset" onClick={() => setSeed('GOOD99')}>填入演示局 GOOD99</button>
        </details>
      </div>
      <div className="hazard-strip" aria-hidden="true" />
    </div>
    <div className="cover-footer">
      <span><ClipboardCheck size={17} /> 接单与排程</span><span><Wrench size={17} /> 设备联动</span><span><ScanLine size={17} /> 首检与复核</span>
      {best > 0 && <span className="cover-best"><Trophy size={16} /> 最佳结余 {best} 金币</span>}
    </div>
  </main>
}

function Contract({ order, active }: { order: Order | null; active: boolean }) {
  return <section className="panel contract">
    <div className="panel-heading"><h2><ClipboardList size={17} /> 生产工单</h2>{order && <span className="panel-label">{active ? '已签约' : '当班记录'}</span>}</div>
    {order ? <div className="contract-body">
      <strong className="contract-name">{order.title}</strong>
      <p>{incomingRisk(order)}</p>
      <OrderFacts order={order} />
      {order.defectCount > 0 && <div className="risk-note"><TriangleAlert size={15} /><span>来料提示 · {DEFECTS[order.defect]}</span></div>}
      {order.premium > 0 && <div className="audit-note"><ShieldCheck size={15} /> 溢价复核概率 {order.auditChance}%</div>}
    </div> : <div className="contract-empty"><p>从右侧选择这班的客户订单。</p></div>}
  </section>
}

function OrderPicker({ run, select }: { run: RunState; select: (order: Order) => void }) {
  return <div className="side-content order-list">
    <p className="side-intro">选一份订单，签约时支付来料费。</p>
    {run.orders.map(order => {
      const net = order.payout - order.cost
      return <article className="order-option" key={order.id}>
        <div className="order-option-top">
          <span className="order-symbol"><Boxes size={19} /></span>
          <h3>{order.title}</h3>
          <span className="order-profit">净赚 +{net}{order.premium > 0 ? ` / 溢价再 +${order.premium}` : ''}</span>
        </div>
        <p>{incomingRisk(order)}</p>
        <OrderFacts order={order} />
        {order.premium > 0 && <p className="option-audit">溢价复核 {order.auditChance}%</p>}
        <button className="button full" disabled={run.cash < order.cost} onClick={() => select(order)}>
          {run.cash < order.cost ? '来料费不足' : '接这份订单'}
        </button>
      </article>
    })}
  </div>
}

function Timeline({ events }: { events: ProductionEvent[] }) {
  return <ol className="timeline" aria-label="生产流水">{events.map(event => <li className={'timeline-' + event.tone} key={event.id}>
    <span className="event-icon"><StageIcon stage={event.stage} /></span>
    <div><strong>{event.title}</strong><p>{event.description}</p></div>
  </li>)}</ol>
}

function cardFlowRank(id: CardId) {
  if (id === 'bench-repair') return 3
  const category = CARDS[id].category
  if (category === 'support') return 0
  if (category === 'forming') return 1
  return 2
}

function lineOrderIssue(line: CardId[]) {
  const formingIndex = line.findIndex(id => CARDS[id].category === 'forming')
  const inspectionIndex = line.findIndex(id => CARDS[id].category === 'inspection')
  const repairIndex = line.indexOf('bench-repair')
  const mispositionedPrep = line.find((id, index) =>
    id !== 'bench-repair' && CARDS[id].category === 'support' && formingIndex >= 0 && index > formingIndex)
  if (inspectionIndex >= 0 && formingIndex >= 0 && inspectionIndex < formingIndex) {
    return { title: '检测排在加工前', detail: '检测必须放在加工之后，才能获得首检记录。' }
  }
  if (mispositionedPrep) {
    return { title: CARDS[mispositionedPrep].title + '排在加工后', detail: '校准/供料类准备工序需排在加工之前才能生效。' }
  }
  if (repairIndex >= 0 && inspectionIndex >= 0 && repairIndex < inspectionIndex) {
    return { title: '台钳返修排在检测前', detail: '人工返修需排在检测工序之后才能修补拦截件。' }
  }
  return null
}

function sortLineByFlow(run: RunState): RunState {
  const sorted = [...run.line].sort((left, right) => cardFlowRank(left) - cardFlowRank(right))
  return { ...run, line: sorted }
}

function recommendLine(run: RunState): RunState {
  if (run.phase !== 'plan') return run
  const plan = getBatchPlan(run)
  const targetQty = Math.max(0, (run.order?.quantity ?? 0) - (run.batches[0]?.shipped ?? 0))
  const defect = plan?.defectCount ? plan.defect : null
  const picks: CardId[] = []
  if (defect === 'position' && run.hand.includes('calibration')) picks.push('calibration')
  else if (defect === 'heat' && run.hand.includes('cooling')) picks.push('cooling')
  else if ((defect === 'pressure' || defect === 'heat') && run.hand.includes('load-balance')) picks.push('load-balance')
  else if (targetQty > 7 && run.hand.includes('buffer-feed')) picks.push('buffer-feed')
  else if (targetQty > 7 && run.hand.includes('cascade-feed')) picks.push('cascade-feed')

  const formingOrder: CardId[] = targetQty > 7
    ? ['fast-press', 'adaptive-press', 'standard-press', 'slow-press']
    : ['adaptive-press', 'standard-press', 'fast-press', 'slow-press']
  const forming = formingOrder.find(id => run.hand.includes(id))
  if (forming) picks.push(forming)

  const inspectionOrder: CardId[] = ['closed-loop-inspection', 'full-inspection', 'inline-inspection']
  const inspection = inspectionOrder.find(id => run.hand.includes(id))
  if (inspection) picks.push(inspection)

  if (picks.length < MAX_LINE && !picks.some(id => CARDS[id].category === 'support')) {
    if (run.hand.includes('bench-repair') && (plan?.defectCount ?? 0) > 0) picks.push('bench-repair')
    else if (run.hand.includes('buffer-feed')) picks.push('buffer-feed')
  }
  return { ...run, line: picks.slice(0, MAX_LINE).sort((left, right) => cardFlowRank(left) - cardFlowRank(right)) }
}

function Shift1Coach({ run, forecastReady, running }: { run: RunState; forecastReady: boolean; running: boolean }) {
  if (run.shift !== 1 || running) return null
  const messages: Record<Exclude<RunState['phase'], 'ended'>, string> = {
    order: '新手引导 1/4：选一份订单签约，标题旁已标出净赚金币。',
    plan: forecastReady
      ? '产线就绪！点「开工生产」（或按 Enter）看流水线实时运转。'
      : '新手引导 2/4：点下方手牌选 1 张加工 + 1 张检测，系统会自动帮你顺排。',
    report: '新手引导 3/4：核对装箱与首检数，点「如实申报」收货款进入商店。',
    shop: '新手引导 4/4：可以买 1 件设备并免费挑 1 张图纸强化后续手牌，随后进入第 2 班。',
  }
  return <div className="coach-banner" role="status"><ShieldCheck size={15} /><span>{messages[run.phase as Exclude<RunState['phase'], 'ended'>]}</span></div>
}

function lineProtectionAndSynergies(run: RunState, defect: Defect | null, defectCount: number) {
  const hasCard = (id: CardId) => run.line.includes(id)
  const hasEq = (id: EquipmentId) => run.equipment.includes(id)
  const protections: string[] = []
  if (defect && defectCount > 0) {
    if (hasCard('slow-press')) protections.push('低速加工(-3)')
    else if (hasCard('adaptive-press')) protections.push('自适应冲压(-2)')
    else if (hasCard('standard-press')) protections.push('标准冲压(-1)')
    if (defect === 'position') {
      if (hasCard('calibration')) protections.push('换模校准(-2)')
      if (hasEq('precision-fixture')) protections.push('精密夹具(-2)')
    } else if (defect === 'heat') {
      if (hasCard('cooling')) protections.push('预冷工位(-2)')
      if (hasCard('load-balance')) protections.push('负载均衡(-1)')
      if (hasEq('cooling-fan')) protections.push('循环冷却扇(-2)')
    } else if (defect === 'pressure') {
      if (hasCard('load-balance')) protections.push('负载均衡(-2)')
      if (hasEq('regulator')) protections.push('稳压模组(-1)')
    }
  }
  const synergies: string[] = []
  if (hasEq('twin-die') && hasCard('fast-press')) synergies.push('双腔模具 +2件/+1定位偏差')
  if (hasEq('feed-magazine') && (hasCard('slow-press') || hasCard('standard-press') || hasCard('adaptive-press'))) {
    synergies.push('双道料仓 +2件')
  }
  if (hasEq('repair-arm') && hasEq('retest-lane')) synergies.push('自动返修复检闭环(2件)')
  else if (hasEq('repair-arm')) synergies.push('返修臂已就位(缺复检专线)')
  if (hasEq('material-reclaimer')) synergies.push('未修件回收抵币')
  return { protections, synergies }
}

function Arrange({ run, update, start, forecast }: {
  run: RunState; update: (next: RunState) => void; start: () => void; forecast: Production | null
}) {
  const batchPlan = getBatchPlan(run)
  const previous = run.batch > 1 ? run.batches[0] : undefined
  const issue = lineOrderIssue(run.line)
  const input = forecast ? forecast.produced - (previous?.produced ?? 0) : 0
  const { protections, synergies } = lineProtectionAndSynergies(run, batchPlan?.defect ?? null, batchPlan?.defectCount ?? 0)
  return <div className="side-content">
    <p className="side-intro">{previous ? '首批已经入箱。补产使用新一批来料，可以重新排牌。' : '点选手牌或拖入工位，系统会自动按流程顺排。'}
      {run.line.length === 0 && <button type="button" className="quick-pick-button" onClick={() => update(recommendLine(run))}>推荐排线</button>}
    </p>
    <ol className="queue" aria-label="工序从左到右执行">
      {Array.from({ length: MAX_LINE }, (_, index) => {
        const id = run.line[index]
        const card = id ? CARDS[id] : null
        return <li key={index} className={card ? 'queue-filled' : 'queue-empty'}
          onDragOver={event => {
            if (event.dataTransfer.types.includes(CARD_DRAG_TYPE)) event.preventDefault()
          }}
          onDrop={event => {
            event.preventDefault()
            const dropped = event.dataTransfer.getData(CARD_DRAG_TYPE) as CardId
            if (!run.hand.includes(dropped)) return
            const selected = run.line.includes(dropped) ? run : playCard(run, dropped)
            const from = selected.line.indexOf(dropped)
            if (from >= 0) update(moveCard(selected, from, Math.min(index, selected.line.length - 1)))
          }}>
          <span className="queue-index">{index + 1}</span>
          {card ? <>
            <span className="queue-symbol"><AssetIcon icon={card.icon} category={card.category} size={22} /></span>
            <span className="queue-title">{card.title}</span>
            <div className="queue-tools">
              <button className="mini-button" disabled={index === 0} aria-label={card.title + '前移'} onClick={() => update(moveCard(run, index, index - 1))}>前</button>
              <button className="mini-button" disabled={index === run.line.length - 1} aria-label={card.title + '后移'} onClick={() => update(moveCard(run, index, index + 1))}>后</button>
              <button className="mini-button" aria-label={'移除' + card.title} onClick={() => update(removeCard(run, id))}><X size={14} /></button>
            </div>
          </> : <><span className="queue-symbol"><Plus size={20} /></span><span>空工位</span></>}
        </li>
      })}
    </ol>
    {batchPlan && batchPlan.number > 1 && <div className="supplement-hint">
      <PackagePlus size={16} /><span>来料上限 {batchPlan.limit} 件 · {DEFECTS[batchPlan.defect]}风险</span>
    </div>}
    {(batchPlan && batchPlan.defectCount > 0 || synergies.length > 0) && <div className="synergy-strip" aria-label="产线联动与防护">
      {batchPlan && batchPlan.defectCount > 0 && <div className={'synergy-row ' + (protections.length > 0 ? 'is-ok' : 'is-warn')}>
        {protections.length > 0 ? <ShieldCheck size={14} /> : <TriangleAlert size={14} />}
        <span>{protections.length > 0
          ? `针对${DEFECTS[batchPlan.defect]}：${protections.join(' + ')}`
          : `本批含 ${batchPlan.defectCount} 件${DEFECTS[batchPlan.defect]}风险，当前未配防护`}</span>
      </div>}
      {synergies.length > 0 && <div className="synergy-chips">
        {synergies.map(text => <span key={text} className="synergy-chip">{text}</span>)}
      </div>}
    </div>}
    {forecast && <div className={'forecast ' + (issue ? 'forecast-warning' : '')}>
      <Gauge size={20} /><div>
        <strong>{issue ? issue.title : '这批计划加工 ' + input + ' 件'}</strong>
        <small>{issue ? issue.detail : '首检和入箱数量在生产后揭晓。'}</small>
        {issue && <button type="button" className="line-sort-button" onClick={() => update(sortLineByFlow(run))}>一键顺排 (R)</button>}
      </div>
    </div>}
    <button className="button primary full" disabled={!forecast} onClick={start}><Play size={17} fill="currentColor" /> {run.batch > 1 ? '启动补产' : '开工生产'}</button>
    {!forecast && <p className="caption muted">至少排入一道加工和一道检测。</p>}
  </div>
}

function reportPayment(order: Order, production: Production) {
  const base = Math.floor(order.payout * Math.min(production.shipped, order.quantity) / order.quantity) + production.salvageCredit
  const eligible = order.premium > 0 && production.shipped >= order.quantity
  return { base, eligible, qualifies: eligible && production.firstYield >= order.minYield }
}

function Report({ run, order, production, events, running, skip, settle, declare, refill }: {
  run: RunState
  order: Order; production: Production; events: ProductionEvent[]; running: boolean
  skip: () => void; settle: (claim: boolean) => void; declare: () => void; refill: () => void
}) {
  const { base, eligible, qualifies } = reportPayment(order, production)
  const refillPrice = supplementalCost(run)
  const isShort = production.shipped < order.quantity
  const extraBase = order.payout - (base - production.salvageCredit)
  if (running) return <div className="side-content">
    <div className="working"><Activity size={20} /><strong>{run.batch > 1 ? '正在执行补产' : '正在加工首批'}</strong></div>
    <Timeline events={events} />
    <button className="button full quiet" onClick={skip}><SkipForward size={17} /> 查看生产结果</button>
  </div>

  return <div className="side-content report">
    {run.batch > 1 && <small className="caption muted">首批和补产数据合计</small>}
    <dl className="report-metrics">
      <div><dt>投入</dt><dd>{production.produced}<small> 件</small></dd></div>
      <div><dt>首检通过</dt><dd>{production.firstPass}<small> 件</small></dd></div>
      <div><dt>返修通过</dt><dd>{production.repaired}<small> 件</small></dd></div>
      <div><dt>装箱</dt><dd>{production.shipped}<small> / {order.quantity}</small></dd></div>
    </dl>
    <div className="yield-line"><span>实际首检良率</span><strong>{production.firstYield}%</strong></div>
    <div className="progress-track"><i style={{ width: production.firstYield + '%' }} /></div>
    {refillPrice !== null && <div className="supplement-choice">
      <div className="supplement-title"><PackagePlus size={22} /><div><strong>差 {order.quantity - production.shipped} 件装满</strong><small>补产重新抽牌，交满最多多拿 {extraBase} 金币基础货款。</small></div></div>
      <button className="button primary full" disabled={run.cash < refillPrice} onClick={refill}>
        {run.cash < refillPrice ? '现金不足以补产' : '买料补产'} <b>−{refillPrice}</b>
      </button>
    </div>}
    {isShort && refillPrice === null && <div className="risk-note"><TriangleAlert size={16} /><span>还差 {order.quantity - production.shipped} 件。按实际交付量收款。</span></div>}
    <button className={'button full ' + (isShort && refillPrice !== null && run.cash >= refillPrice ? 'quiet' : 'primary')} onClick={() => settle(qualifies)}>
      <Check size={17} /> {isShort ? '按现有数量出货' : '如实申报'} <b>+{base + (qualifies ? order.premium : 0)}</b>
    </button>
    {eligible && !qualifies && <button className="button full risk-button" onClick={declare}>申报首检达标 <b>+{base + order.premium}</b></button>}
    {production.salvageCredit > 0 && <p className="caption muted">到账金额含回收材料的 {production.salvageCredit} 金币。</p>}
    <details className="production-details">
      <summary><ChevronDown size={15} /> 原始生产记录</summary>
      {run.batches.length > 1 ? run.batches.map(batch => <div key={batch.batch} className="batch-log">
        <strong>{batch.batch === 1 ? '首批' : '补产'}</strong><Timeline events={batch.events} />
      </div>) : <Timeline events={events} />}
      <div className="piece-records" aria-label="零件明细">
        {production.pieces.map(piece => <div key={piece.id} className={'piece-record' + (piece.shipped ? ' piece-good' : '')}>
          <code>{piece.id}</code><span>{workpieceStatus[piece.status]}{piece.shipped ? ' · 已发货' : ''}</span>
        </div>)}
      </div>
    </details>
  </div>
}

function offerHintTags(run: RunState, id: EquipmentId, nextDefect: Defect | null, nextDefectCount: number, minimumReserve: number) {
  const tags: { kind: 'counter' | 'synergy' | 'warn'; text: string }[] = []
  const owned = run.equipment.includes(id)
  if (nextDefect && nextDefectCount > 0 && (
    (id === 'precision-fixture' && nextDefect === 'position') ||
    (id === 'cooling-fan' && nextDefect === 'heat') ||
    (id === 'regulator' && nextDefect === 'pressure')
  )) {
    tags.push({ kind: 'counter', text: '克制下班·' + DEFECTS[nextDefect] })
  }
  if ((id === 'retest-lane' && run.equipment.includes('repair-arm')) || (id === 'repair-arm' && run.equipment.includes('retest-lane'))) {
    tags.push({ kind: 'synergy', text: '配齐自动闭环' })
  } else if (id === 'precision-fixture' && run.equipment.includes('twin-die')) {
    tags.push({ kind: 'synergy', text: '抵消双腔偏差' })
  } else if (id === 'feed-magazine' && run.drafted.includes('adaptive-press')) {
    tags.push({ kind: 'synergy', text: '适配自适应冲压' })
  }
  if (!owned && run.cash >= EQUIPMENT[id].price && run.cash - EQUIPMENT[id].price < minimumReserve) {
    tags.push({ kind: 'warn', text: '买后下班缺来料费' })
  }
  return tags
}

function Shop({ run, update }: { run: RunState; update: (next: RunState) => void }) {
  const upcoming = useMemo(() => getUpcomingOrders(run), [run])
  const minimumReserve = upcoming.length ? Math.min(...upcoming.map(order => order.cost)) : 0
  const reserveShort = run.cash < minimumReserve
  const skipDraft = run.draftOffers.length > 0 && run.draftChoice === null
  const nextPriority = upcoming[1] ?? upcoming[0] ?? null
  return <div className="side-content">
    <div className="shop-caption">
      <span>设备 {run.equipment.length}/{MAX_EQUIPMENT} · 图纸 {run.drafted.length}/{MAX_DRAFTED}</span>
      <strong><Coins size={15} /> {run.cash}</strong>
    </div>
    <div className="offer-list">{run.offers.map(id => {
      const item = EQUIPMENT[id]
      const owned = run.equipment.includes(id)
      const unavailable = !owned && (run.cash < item.price || run.equipment.length >= MAX_EQUIPMENT)
      const tags = offerHintTags(run, id, nextPriority?.defect ?? null, nextPriority?.defectCount ?? 0, minimumReserve)
      return <article className="offer" key={id}>
        <span className="equipment-icon"><AssetIcon icon={item.icon} /></span>
        <div><strong>{item.title}</strong><p>{item.description}</p>
          {tags.length > 0 && <div className="offer-tags">{tags.map(tag => <span key={tag.text} className={'offer-tag offer-tag-' + tag.kind}>{tag.text}</span>)}</div>}
        </div>
        <button className="price-button" disabled={owned || unavailable} onClick={() => update(buyEquipment(run, id))}
          aria-label={owned ? '已安装' + item.title : '购买' + item.title + '，' + item.price + '金币'}>{owned ? <Check size={16} /> : <><Coins size={13} /> {item.price}</>}</button>
      </article>
    })}</div>
    {upcoming.length > 0 && <div className="shop-forecast"><strong>下一班订单预告</strong>
      {upcoming.map(order => <div key={order.id}>
        <span>{order.title} · {order.quantity} 件 <small>{order.defectCount > 0 ? DEFECTS[order.defect] : '来料稳定'}</small></span><span>来料 {order.cost}</span>
      </div>)}
    </div>}
    {reserveShort && <div className="risk-note"><TriangleAlert size={15} /> 余额不足以支付下一班来料，继续将结束本局。</div>}
    <button className="button primary full" onClick={() => update(nextShift(run))}><Play size={17} />
      {run.shift >= TOTAL_SHIFTS || reserveShort ? '开始终局对账' : skipDraft ? '跳过图纸，开始下一班' : '开始下一班'}
    </button>
  </div>
}

function Result({ run, replay, newRun, ledger }: {
  run: RunState; replay: () => void; newRun: () => void; ledger: () => void
}) {
  const won = run.result === 'won'
  const completed = run.ledger.filter(entry => entry.production.shipped >= entry.order.quantity).length
  const shipped = run.ledger.reduce((total, row) => total + row.production.shipped, 0)
  const falseClaims = run.ledger.filter(entry => !entry.truthful).length
  const auditPenalty = run.audits.reduce((sum, audit) => sum + audit.clawback + audit.fee, 0)
  const cleanRecord = falseClaims === 0
  const badgeText = won
    ? (cleanRecord ? '零虚报 · 守正匠心' : auditPenalty > 0 ? '经复核后仍达标' : '带险通关 · 未被抽中')
    : (auditPenalty > 0 ? `虚报被复核扣减 ${auditPenalty} 金币` : cleanRecord ? '记录全部真实 · 产线产能待提升' : '虚报且未能达标')
  const goals = [
    { label: `交满订单 ${completed}/${MIN_FILLED_ORDERS}`, met: completed >= MIN_FILLED_ORDERS },
    { label: `累计交付 ${shipped}/${SHIPPING_TARGET}`, met: shipped >= SHIPPING_TARGET },
    { label: `对账现金 ${run.cash}/${CASH_TARGET}`, met: run.cash >= CASH_TARGET },
  ]
  return <main className="result-wrap site-width">
    <section className={'result-sheet panel ' + (won ? 'won' : 'lost')}>
      <div className="result-mark">{won ? <Trophy size={46} /> : <Flag size={46} />}</div>
      <h1>{won ? '工厂通过验收' : '本局未通过'}</h1>
      <div className={'result-badge ' + (cleanRecord ? 'is-clean' : 'is-flagged')}>
        {cleanRecord ? <ShieldCheck size={15} /> : <TriangleAlert size={15} />}
        <span>{badgeText}</span>
      </div>
      <p>{run.endReason || '所有班次已完成对账。'}</p>
      <div className="result-goals" aria-label="验收分项">
        {goals.map(goal => <span key={goal.label} className={'result-goal ' + (goal.met ? 'is-met' : 'is-miss')}>
          {goal.met ? <Check size={13} /> : <X size={13} />} {goal.label}
        </span>)}
      </div>
      <div className="result-stats">
        <Stat icon={<Boxes size={21} />} label="累计交付" value={shipped + ' 件'} />
        <Stat icon={<ClipboardCheck size={21} />} label="交满订单" value={completed + '/' + TOTAL_SHIFTS} />
        <Stat icon={<Coins size={21} />} label="最终结余" value={run.cash + ' 金币'} />
      </div>
      {run.audits.length > 0 && <div className="result-audits">
        <h2><ShieldCheck size={18} /> 客户复核</h2>
        {run.audits.map(audit => <p key={audit.shift}>{audit.orderTitle} · {audit.matched ? '记录与申报一致' : '追回 ' + audit.clawback + ' 金币，另扣 ' + audit.fee + ' 金币'}</p>)}
      </div>}
      <div className="result-actions">
        <button className="button primary" onClick={newRun}><Play size={17} /> 新开一局</button>
        <button className="button" onClick={replay}><RotateCcw size={17} /> 重玩同种子</button>
        <button className="button quiet" onClick={ledger}><History size={17} /> 订单台账</button>
      </div>
      <div className="result-seed">种子 <code>{run.seed}</code></div>
      <div className="hazard-strip" aria-hidden="true" />
    </section>
  </main>
}

export function App() {
  const [run, setRun] = useState(loadRun)
  const [options, setOptions] = useState(loadOptions)
  const [view, setView] = useState<'cover' | 'game'>('cover')
  const [modal, setModal] = useState<ModalType | null>(null)
  const [seed, setSeed] = useState(() => new URLSearchParams(location.search).get('seed')?.slice(0, 32) ?? '')
  const [animation, setAnimation] = useState<number | null>(null)
  const [cashDelta, setCashDelta] = useState<{ amount: number; key: number } | null>(null)
  const [trackedCash, setTrackedCash] = useState<{ shiftKey: string; cash: number } | null>(null)
  const production = run?.phase === 'report' ? run.production : null
  const forecast = useMemo(() => run?.phase === 'plan' ? previewProduction(run) : null, [run])
  const running = production !== null && animation !== null
  const visibleEvents = production?.events.slice(0, animation ?? undefined) ?? []
  const currentEvent = visibleEvents.at(-1)

  useEffect(() => { if (run) saveRun(run) }, [run])
  useEffect(() => {
    if (!run) { setTrackedCash(null); setCashDelta(null); return }
    const shiftKey = run.seed
    if (trackedCash && trackedCash.shiftKey === shiftKey && trackedCash.cash !== run.cash) {
      const amount = run.cash - trackedCash.cash
      setCashDelta({ amount, key: Date.now() })
    }
    setTrackedCash({ shiftKey, cash: run.cash })
  }, [run?.seed, run?.cash])
  useEffect(() => {
    if (!cashDelta) return
    const timer = window.setTimeout(() => setCashDelta(null), 950)
    return () => window.clearTimeout(timer)
  }, [cashDelta])
  useEffect(() => { saveOptions(options) }, [options])
  useEffect(() => {
    if (run?.result === 'won') setOptions(previous => run.cash > previous.best ? { ...previous, best: run.cash } : previous)
  }, [run])

  useEffect(() => {
    if (animation === null || !production) return
    if (options.sound && animation > 0) {
      if (animation === production.events.length) {
        playTone('success')
      } else {
        const revealed = production.events[animation - 1]
        const stageTone: Record<ProductionEvent['stage'], ToneKind> = {
          prep: 'machine',
          forming: 'press',
          inspection: revealed?.tone === 'bad' ? 'warn' : 'scan',
          repair: revealed?.tone === 'bad' ? 'warn' : 'repair',
          retest: revealed?.tone === 'bad' ? 'warn' : 'repair',
          shipping: revealed?.tone === 'good' ? 'coin' : 'warn',
        }
        playTone(revealed ? stageTone[revealed.stage] : 'machine')
      }
    }
    const timer = window.setTimeout(() => {
      setAnimation(animation >= production.events.length ? null : animation + 1)
    }, animation === 0 ? 150 : 380)
    return () => window.clearTimeout(timer)
  }, [animation, production, options.sound])

  const update = useCallback((next: RunState) => {
    if (next !== run && options.sound) {
      if (next.phase === 'ended') playTone(next.result === 'won' ? 'victory' : 'warn')
      else if (next.cash > (run?.cash ?? 0) && next.phase === 'shop') playTone('coin')
      else playTone()
    }
    if (next.phase !== run?.phase) scrollDisplayToTop()
    setRun(next)
  }, [run, options.sound])

  const toggleCard = useCallback((id: CardId) => {
    if (run?.phase !== 'plan') return
    const next = playCard(run, id)
    update(run.line.includes(id) ? next : sortLineByFlow(next))
  }, [run, update])

  const runLine = useCallback(() => {
    if (!run) return
    const next = startProduction(run)
    if (next === run) return
    setAnimation(window.matchMedia('(prefers-reduced-motion: reduce)').matches ? null : 0)
    update(next)
  }, [run, update])

  useEffect(() => {
    if (view !== 'game' || !run || modal) return
    function hotkey(event: KeyboardEvent) {
      if (event.repeat || event.ctrlKey || event.altKey || event.metaKey ||
        (event.target instanceof HTMLElement && event.target.matches('input, textarea, select, [contenteditable]'))) return
      if (run!.phase === 'order' && /^[12]$/.test(event.key)) {
        const picked = run!.orders[Number(event.key) - 1]
        if (picked && run!.cash >= picked.cost) update(chooseOrder(run!, picked.id))
        return
      }
      if (run!.phase === 'report' && running && (event.key === ' ' || event.key === 'Enter')) {
        if (event.target instanceof HTMLElement && event.target.closest('button, a, summary')) return
        event.preventDefault()
        setAnimation(null)
        return
      }
      if (run!.phase !== 'plan') return
      if (/^[1-6]$/.test(event.key)) {
        const id = run!.hand[Number(event.key) - 1]
        if (id) toggleCard(id)
        return
      }
      if ((event.key === 'r' || event.key === 'R') && lineOrderIssue(run!.line)) {
        update(sortLineByFlow(run!))
        return
      }
      if ((event.key === 'Enter' || event.key === ' ') && forecast) {
        if (event.target instanceof HTMLElement && event.target.closest('button, a, summary')) return
        event.preventDefault()
        runLine()
      }
    }
    window.addEventListener('keydown', hotkey)
    return () => window.removeEventListener('keydown', hotkey)
  }, [view, run, modal, running, forecast, toggleCard, update, runLine])

  function begin(nextSeed?: string) {
    const next = createRun(nextSeed)
    setTrackedCash({ shiftKey: next.seed, cash: next.cash })
    setCashDelta(null)
    setAnimation(null)
    setModal(null)
    setRun(next)
    setView('game')
    scrollDisplayToTop()
    if (options.sound) playTone('success')
  }

  function openNewRun() {
    if (run && run.phase !== 'ended') setModal('reset')
    else begin(seed.trim() || undefined)
  }

  function applySettlement(claim: boolean) {
    if (!run || running) return
    update(settleOrder(run, claim))
    setModal(null)
  }

  const close = () => setModal(null)
  const playing = view === 'game' && run !== null
  const completed = run?.ledger.filter(entry => entry.production.shipped >= entry.order.quantity).length ?? 0
  const shipped = run?.ledger.reduce((total, entry) => total + entry.production.shipped, 0) ?? 0
  const activeBatch = run?.batches.at(-1)
  const batchPlan = run ? getBatchPlan(run) : null
  const showPieces = run?.phase === 'shop' ? activeBatch ?? run.production : production ? activeBatch ?? production : null
  const stageCaption = running ? currentEvent?.title : run?.phase === 'shop' ? '当班货款已结算' : production ? (run?.batch === 2 ? '补产结束' : '首批结束') : undefined
  const packed = run?.phase === 'report' && running ?
    (run.batch > 1 ? run.batches[0]?.shipped ?? 0 : 0) + (visibleEvents.some(event => event.stage === 'shipping') ? showPieces?.shipped ?? 0 : 0)
    : (production?.shipped ?? run?.production?.shipped ?? (run?.batch === 2 ? run.batches[0]?.shipped : 0) ?? 0)
  const pieceNumbers = showPieces && {
    manufactured: !running || visibleEvents.some(event => event.stage === 'forming') ? showPieces.produced : 0,
    passed: !running || visibleEvents.some(event => event.stage === 'inspection') ? showPieces.firstPass : 0,
    reworked: !running || visibleEvents.some(event => event.stage === 'retest') ? showPieces.repaired : 0,
    shipped: !running || visibleEvents.some(event => event.stage === 'shipping') ? showPieces.shipped : 0,
  }

  return <DisplayShell>
    <header className="topbar">
      <div className="topbar-inner site-width">
        <button className="brand-button" aria-label="良率99% · 返回主菜单" onClick={() => { setView('cover'); scrollDisplayToTop() }}><Brand /></button>
        {playing && <div className="top-progress" aria-label={'第' + run.shift + '班，共' + TOTAL_SHIFTS + '班'}>
          {Array.from({ length: TOTAL_SHIFTS }, (_, index) => <span key={index} className={index < run.shift - 1 ? 'done' : index === run.shift - 1 ? 'active' : ''}>{index < run.shift - 1 ? <Check size={13} /> : index + 1}</span>)}
        </div>}
        <nav className="top-actions" aria-label="游戏菜单">
          {playing && <button className="icon-button" aria-label="订单台账" title="订单台账" onClick={() => setModal('ledger')}><History size={19} /></button>}
          <FullscreenButton />
          <button className="icon-button" aria-label={options.sound ? '关闭音效' : '开启音效'} aria-pressed={options.sound}
            title={options.sound ? '关闭音效' : '开启音效'} onClick={() => {
              if (!options.sound) playTone()
              setOptions({ ...options, sound: !options.sound })
            }}>{options.sound ? <Volume2 size={19} /> : <VolumeX size={19} />}</button>
          <button className="button help-button" onClick={() => setModal('rules')}><BookOpen size={17} /><span>玩法</span></button>
        </nav>
      </div>
    </header>

    {!playing ? <Cover run={run} best={options.best} start={openNewRun} resume={() => setView('game')}
      showRules={() => setModal('rules')} seed={seed} setSeed={setSeed} /> : run.phase === 'ended' ?
      <Result run={run} replay={() => begin(run.seed)} newRun={() => begin()} ledger={() => setModal('ledger')} /> :
      <main className={'game site-width table-' + run.phase}>
        <div className="game-status">
          <div className="game-title"><h1>第 {run.shift} 班</h1><span>{phaseNames[run.phase]}</span></div>
          <div className="status-metrics">
            <Stat icon={<Coins size={19} />} label="可用现金" value={<>{run.cash}{cashDelta && <em key={cashDelta.key} className={'cash-delta ' + (cashDelta.amount > 0 ? 'is-gain' : 'is-spend')}>{cashDelta.amount > 0 ? '+' + cashDelta.amount : cashDelta.amount}</em>}</>} />
            <Stat icon={<ClipboardCheck size={19} />} label="交满订单" value={completed + '/' + TOTAL_SHIFTS} />
            <Stat icon={<Boxes size={19} />} label="累计交付" value={shipped + '/' + SHIPPING_TARGET} />
            <Stat icon={<Flag size={19} />} label="结余目标" value={CASH_TARGET} />
          </div>
        </div>
        <Shift1Coach run={run} forecastReady={Boolean(forecast)} running={running} />
        <div className="factory-table">
          <section className="workbench panel">
            <div className="panel-heading">
              <h2><Factory size={18} /> 生产车间</h2>
              <div className="bench-actions">
                {run.order && <button className="bench-button" onClick={() => setModal('contract')}><ClipboardList size={15} /> 工单</button>}
                <button className="bench-button" onClick={() => setModal('equipment')}><Wrench size={15} /> 设备 <b>{run.equipment.length}</b></button>
              </div>
            </div>
            {run.order && <div className="order-strip">
              <strong>{run.order.title}</strong><span><Boxes size={14} /> 目标 {run.order.quantity} 件</span>
              {(batchPlan?.defectCount ?? run.order.defectCount) > 0 &&
                <span className="strip-warning"><TriangleAlert size={14} />{DEFECTS[batchPlan?.defect ?? run.order.defect]}</span>}
              {run.order.premium > 0 && <span className="strip-premium"><Coins size={14} /> 首检 ≥{run.order.minYield}% +{run.order.premium}</span>}
            </div>}
            {run.order && (run.phase === 'plan' || run.phase === 'report' || run.phase === 'shop') &&
              <ShiftRibbon batch={run.batch === 2 ? 2 : 1} shipped={packed} target={run.order.quantity} phase={running ? 'plan' : run.phase}
                firstBatchShipped={run.batch > 1 ? run.batches[0]?.shipped : undefined} />}
            <FactoryStage variant="play" phase={running ? 'running' : showPieces ? 'complete' : 'idle'}
              activeStage={currentEvent ? stations[currentEvent.stage] : 'intake'} pieces={pieceNumbers || undefined}
              caption={stageCaption} installed={run.equipment.length} events={visibleEvents} />
            {run.equipment.length > 0 && <div className="active-modules" aria-label="已安装设备">{run.equipment.map(id => {
              const item = EQUIPMENT[id]
              const triggered = running && currentEvent?.title === item.title
              return <button key={id} className={'module-chip' + (triggered ? ' module-triggered' : '')} onClick={() => setModal('equipment')} title={item.description}>
                <AssetIcon icon={item.icon} size={14} />{item.title}{triggered && <b>+{currentEvent.count}</b>}
              </button>
            })}</div>}
            {run.phase === 'shop' && run.draftOffers.length > 0 && <DraftChoice cards={run.draftOffers.map(id => {
              const card = CARDS[id]
              const upcoming = getUpcomingOrders(run)
              const nextOrder = upcoming[1] ?? upcoming[0]
              let tag: string | undefined
              if (id === 'adaptive-press' && run.equipment.includes('feed-magazine')) tag = '料仓联动'
              else if (id === 'load-balance' && nextOrder && nextOrder.defectCount > 0 && (nextOrder.defect === 'pressure' || nextOrder.defect === 'heat')) {
                tag = '克制下班'
              } else if (id === 'closed-loop-inspection') tag = '免排返修位'
              else if (id === 'cascade-feed') tag = '+3产能/+1热漂'
              return { id, title: card.title, description: card.description, tag, icon: <AssetIcon icon={card.icon} category={card.category} size={24} /> }
            })} selected={run.draftChoice} choose={id => update(draftCard(run, id as CardId))} />}
          </section>
          <section className="panel phase-console">
            <div className="panel-heading"><h2>
              {run.phase === 'order' ? <ClipboardList size={18} /> : run.phase === 'plan' ? <Factory size={18} /> :
                run.phase === 'report' ? <ScanLine size={18} /> : <ShoppingBag size={18} />}
              {running ? '生产流水' : phaseNames[run.phase]}
            </h2></div>
            {run.phase === 'order' && <OrderPicker run={run} select={order => update(chooseOrder(run, order.id))} />}
            {run.phase === 'plan' && <Arrange run={run} update={update} forecast={forecast} start={runLine} />}
            {run.phase === 'report' && run.order && production && <Report run={run} order={run.order} production={production} events={visibleEvents}
              running={running} skip={() => setAnimation(null)} settle={applySettlement} declare={() => setModal('declaration')}
              refill={() => update(startSupplementalBatch(run))} />}
            {run.phase === 'shop' && <Shop run={run} update={update} />}
          </section>
        </div>
        {run.phase === 'plan' && <section className="hand hand-dock" aria-label="手牌">
          <div className="hand-heading"><h2>本班手牌 <small>{run.hand.length} 张</small></h2><span>点选或拖入工位 · 键盘 1–{run.hand.length}</span></div>
          <div className="cards">{run.hand.map((id, index) => <HandCard key={id} id={id} order={index}
                picked={run.line.includes(id)} drafted={run.drafted.includes(id)} onClick={() => toggleCard(id)} />)}</div>
        </section>}
        <div className="game-footer"><span>种子 <code>{run.seed}</code></span><span>进度自动保存在此浏览器</span></div>
      </main>}

    {modal === 'rules' && <Modal title="怎么玩" close={close}><Rules /></Modal>}
    {modal === 'catalog' && <Modal title="设备图鉴" close={close}><Catalog /></Modal>}
    {modal === 'equipment' && run && <Modal title="本局设备" close={close}>
      {run.equipment.length > 0 ? <Catalog ids={run.equipment} /> : <p>交付首份订单后，可以在设备商店购买设备。</p>}
      <div className="modal-actions"><button className="button" onClick={() => setModal('catalog')}>查看设备图鉴</button></div>
    </Modal>}
    {modal === 'contract' && run?.order && <Modal title="当班订单" close={close}>
      <Contract order={run.order} active={run.phase === 'plan' || run.phase === 'report'} />
    </Modal>}
    {modal === 'ledger' && run && <Modal title="订单台账" close={close}><Ledger run={run} /></Modal>}
    {modal === 'reset' && <Modal title="新开一局" close={close}>
      <p>当前班次进度将被新的工厂取代。</p><div className="modal-actions"><button className="button" onClick={close}>保留进度</button>
        <button className="button primary" onClick={() => begin(seed.trim() || undefined)}>新开一局</button></div>
    </Modal>}
    {modal === 'declaration' && run?.order && production && <Modal title="确认首检申报" close={close}>
      <div className="declaration-compare"><div><span>实际首检通过</span><strong>{production.firstPass}/{production.produced} 件</strong></div>
        <div><span>拟申报首检通过</span><strong>{premiumThresholdCount(run.order, production)}/{production.produced} 件</strong></div></div>
      <p>本次先收到 <strong>{run.order.premium} 金币溢价</strong>。客户有 {run.order.auditChance}% 概率在终局复核原始记录。若被查实，将追回溢价并扣 {run.order.auditFee} 金币。</p>
      <div className="modal-actions"><button className="button primary" onClick={() => applySettlement(false)}>按实际首检结算</button>
        <button className="button risk-button" onClick={() => applySettlement(true)}>确认申报达标</button></div>
    </Modal>}
  </DisplayShell>
}
