import { useEffect, useRef } from 'react'
import type { ReactNode } from 'react'
import {
  Activity, Boxes, Check, ClipboardCheck, ClipboardList, Coins, Cpu,
  Factory, Flame, Gauge, ScanLine, Settings2, Snowflake, Sparkles, Truck, Wrench, X, Zap,
} from 'lucide-react'
import {
  CARDS, EQUIPMENT, CASH_TARGET, MAX_DRAFTED, MAX_LINE, MIN_FILLED_ORDERS, SHIPPING_TARGET, TOTAL_SHIFTS,
} from './game'
import type { CardId, EquipmentId, Order, RunState } from './game'

export const CARD_DRAG_TYPE = 'application/x-good-factory-card'

const cardArtPosition: Record<CardId, string> = {
  'slow-press': '0% 0%', 'standard-press': '50% 0%', 'fast-press': '100% 0%',
  cooling: '0% 50%', calibration: '50% 50%', 'buffer-feed': '100% 50%',
  'bench-repair': '0% 100%', 'full-inspection': '50% 100%', 'inline-inspection': '100% 100%',
  'adaptive-press': '50% 0%', 'cascade-feed': '100% 50%',
  'closed-loop-inspection': '100% 100%', 'load-balance': '50% 50%',
}

const cardArt = document.querySelector<HTMLMetaElement>('meta[name="game-cards"]')?.content
  || import.meta.env.BASE_URL + 'factory-cards.webp'

export function Brand() {
  return <span className="brand"><span className="brand-icon"><Factory size={21} strokeWidth={2.35} /></span><span>GOOD<br />FACTORY</span></span>
}

export function AssetIcon({ icon, category, size = 19 }: { icon: string; category?: string; size?: number }) {
  const label = icon.toLowerCase()
  const Icon =
    /cool|heat|snow|fan|冷|风/.test(label) ? Snowflake :
    /camera|scan|inspect|retest|test|check|检|镜/.test(label) ? ScanLine :
    /repair|arm|tool|修|臂|wrench/.test(label) ? Wrench :
    /press|mold|form|冲|压|模|hammer/.test(label) ? Boxes :
    /analytic|data|cpu|诊|台账/.test(label) ? Cpu :
    /power|fast|bolt|zap|速|电/.test(label) ? Zap :
    /gauge|crosshair/.test(label) ? Gauge :
    category === 'forming' ? Factory : category === 'inspection' ? ScanLine : Settings2
  return <Icon size={size} strokeWidth={1.8} aria-hidden="true" />
}

export function Modal({ title, children, close }: { title: string; children: ReactNode; close: () => void }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dialog = ref.current
    if (dialog && !dialog.open) dialog.showModal()
  }, [])
  return <dialog ref={ref} className="modal" aria-labelledby="dialog-title" onCancel={event => {
    event.preventDefault()
    close()
  }} onClick={event => { if (event.target === ref.current) close() }}>
    <div className="modal-body">
      <div className="panel-heading modal-heading"><h2 id="dialog-title">{title}</h2><button className="icon-button" aria-label="关闭" onClick={close}><X size={20} /></button></div>
      {children}
    </div>
  </dialog>
}

export function Rules() {
  return <div className="rules">
    <p>在 {TOTAL_SHIFTS} 个班次内交满至少 <strong>{MIN_FILLED_ORDERS} 单</strong>、累计交付 <strong>{SHIPPING_TARGET} 件</strong>，终局结余至少 <strong>{CASH_TARGET} 金币</strong>。</p>
    <ol>
      <li><strong>看工单接单。</strong>来料在签约时扣款。按订单数量、缺陷来源和首检溢价选择。</li>
      <li><strong>把牌排成产线。</strong>最多 {MAX_LINE} 张牌，必须包含一道加工和一道检测。校准放在加工之前，检测放在加工之后。</li>
      <li><strong>缺件可以补产。</strong>每单最多追加一批来料，会重新抽牌。补料费立即扣款，两批的首检和交付合并结算。</li>
      <li><strong>逛商店构筑。</strong>设备会自动触发。图纸会进入后续每一批手牌，本局可保留 {MAX_DRAFTED} 张。</li>
      <li><strong>交货并申报。</strong>返修件通过复检后可出货，首检记录依然会保留。首检达标可收溢价，虚报可能在终局复核时被追回并产生费用。</li>
    </ol>
    <p className="rule-key"><kbd>1</kbd>–<kbd>6</kbd> 选牌 / 接单，<kbd>R</kbd> 一键顺排产线，<kbd>Enter</kbd> / <kbd>Space</kbd> 开工或跳过演示。</p>
  </div>
}

export function HandCard({ id, picked, order, drafted, onClick }: {
  id: CardId; picked: boolean; order: number; drafted: boolean; onClick: () => void
}) {
  const card = CARDS[id]
  const label = card.category === 'forming' ? '加工' : card.category === 'inspection' ? '检测' : '准备'
  return <button className={'hand-card card-' + card.category + (picked ? ' is-picked' : '') + (drafted ? ' card-drafted' : '')}
    aria-pressed={picked} onClick={onClick} data-card-id={id} draggable
    onDragStart={event => { event.dataTransfer.setData(CARD_DRAG_TYPE, id); event.dataTransfer.effectAllowed = 'move' }}>
    <span className="card-top"><span>{drafted && <Sparkles size={12} aria-label="图纸工序" />}{label}</span><kbd>{order + 1}</kbd></span>
    <span className="card-emblem" aria-hidden="true">
      <span className="card-art" style={{ backgroundImage: 'url("' + cardArt + '")', backgroundPosition: cardArtPosition[id] }} />
      <span className="card-icon"><AssetIcon icon={card.icon} category={card.category} size={17} /></span>
    </span>
    <strong>{card.title}</strong>
    <span className="card-desc">{card.description}</span>
    <span className="card-foot">{picked ? <><Check size={14} /> 已排入</> : <><span className="card-slot-mark" />加入产线</>}</span>
  </button>
}

export const DEFECTS = { heat: '热漂移', pressure: '压力波动', position: '定位偏差' } as const

export function OrderFacts({ order }: { order: Order }) {
  return <dl className="order-facts">
    <div><dt><Boxes size={15} /> 交付量</dt><dd>{order.quantity}</dd></div>
    <div><dt><Coins size={15} /> 来料费</dt><dd>{order.cost}</dd></div>
    <div><dt><Truck size={15} /> 基础货款</dt><dd>{order.payout}</dd></div>
    {order.premium > 0 && <div><dt><Gauge size={15} /> 首检 ≥ {order.minYield}%</dt><dd className="cash-text">+{order.premium}</dd></div>}
  </dl>
}

export function Ledger({ run }: { run: RunState }) {
  return run.ledger.length === 0 ? <div className="empty-log"><ClipboardList size={28} /><p>交付后会在这里记录货款和首检数据。</p></div> :
    <div className="ledger-list">{run.ledger.map(entry => <article className="ledger-entry" key={entry.shift}>
      <div><small>第 {entry.shift} 班</small><strong>{entry.order.title}</strong></div>
      <dl><div><dt>交付</dt><dd>{entry.production.shipped}/{entry.order.quantity}</dd></div>
        <div><dt>首检</dt><dd>{entry.production.firstYield}%</dd></div>
        <div><dt>到账</dt><dd>{entry.payment}</dd></div></dl>
      {entry.batches.length > 1 && <p className="muted">
        两批入箱 {entry.batches.map(batch => batch.shipped).join(' + ')} 件 · 来料共 {entry.materialCost} 金币
      </p>}
      {entry.premiumPaid > 0 && <p className={entry.truthful ? 'ledger-good' : 'ledger-bad'}>
        {entry.truthful ? '达标溢价 +' + entry.premiumPaid : '申报 ' + entry.reportedYield + '%，实际 ' + entry.production.firstYield + '%'}
        {entry.audited ? ' · 已复核' : ''}
      </p>}
    </article>)}
    {run.audits.map(audit => <div className="audit-entry" key={audit.shift}>
      <ClipboardCheck size={17} /><span>第 {audit.shift} 班 · {audit.orderTitle}　{audit.matched ? '申报与原始记录一致' : '追回溢价 ' + audit.clawback + '，复核费 ' + audit.fee}</span>
    </div>)}</div>
}

export function Catalog({ ids }: { ids?: EquipmentId[] }) {
  const items = ids ? ids.map(id => EQUIPMENT[id]) : Object.values(EQUIPMENT)
  return <div className="catalog-grid">{items.map(item => <div className="installed catalog-card" key={item.id}>
    <span className="equipment-icon"><AssetIcon icon={item.icon} /></span>
    <div><strong>{item.title} <small>{item.price} 金币</small></strong><small>{item.description}</small></div>
  </div>)}</div>
}

export function StageIcon({ stage }: { stage: string }) {
  const Icon = stage === 'retest' || stage === 'inspection' ? ScanLine : stage === 'repair' ? Wrench :
    stage === 'forming' ? Flame : stage === 'shipping' ? Truck : Activity
  return <Icon size={17} aria-hidden="true" />
}

