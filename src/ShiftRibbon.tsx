import type { CSSProperties, ReactNode } from 'react'
import { Check, Layers3, Minus, Package, PackageOpen, Plus } from 'lucide-react'
import './shift-ribbon.css'

export type ShiftRibbonProps = {
  batch: 1 | 2
  shipped: number
  target: number
  phase: 'plan' | 'report' | 'shop'
  firstBatchShipped?: number
}

const batches = [1, 2] as const
const maxParcels = 12

export function ShiftRibbon({ batch, shipped, target, phase, firstBatchShipped }: ShiftRibbonProps) {
  const parcelCount = Math.min(maxParcels, Math.max(0, target))
  const filledParcels = target > 0 ? Math.min(parcelCount, Math.max(0, Math.floor(shipped * parcelCount / target))) : 0
  const firstBatchParcels = firstBatchShipped === undefined || target <= 0
    ? (batch === 1 ? filledParcels : 0)
    : Math.min(filledParcels, Math.floor(firstBatchShipped * parcelCount / target))

  return <section className="shift-ribbon" aria-label="本班批次与交付">
    <ol className="shift-ribbon-batches" aria-label="生产批次">
      {batches.map(number => {
        const done = number < batch || (phase === 'shop' && number === batch)
        const current = !done && number === batch
        const supplemental = number === 2 && batch === 1
        const unused = supplemental && (phase === 'shop' || (phase === 'report' && shipped >= target))
        const available = supplemental && phase === 'report' && !unused
        const status = done ? 'done' : current ? 'current' : unused ? 'unused' : available ? 'available' : 'pending'
        const Status = done ? Check : current ? PackageOpen : unused ? Minus : available ? Plus : Package
        const label = done ? '已完成' : current ? '本批' : unused ? '未追加' : available ? '可追加' : '待定'
        return <li key={number} className="shift-ribbon-batch" data-status={status}
          aria-current={current ? 'step' : undefined} aria-label={`第 ${number} 批，${label}`}>
          <Status size={14} aria-hidden="true" />
          <span>{unused || available ? label : `第 ${number} 批`}</span>
        </li>
      })}
    </ol>
    <div className="shift-ribbon-delivery">
      <div className="shift-ribbon-parcels" role="progressbar" aria-label="订单交付"
        aria-valuemin={0} aria-valuemax={Math.max(1, target)} aria-valuenow={Math.min(Math.max(0, shipped), Math.max(1, target))}
        aria-valuetext={`${shipped} / ${target} 件`}>
        {Array.from({ length: parcelCount }, (_, index) => <span key={index} className="shift-ribbon-parcel"
          aria-hidden="true" data-fill={index < firstBatchParcels ? 'first' : index < filledParcels ? 'current' : 'empty'} />)}
      </div>
      <div className="shift-ribbon-quantity" aria-hidden="true">
        <span>交付</span>
        <strong>{shipped}<small>/{target}</small></strong>
      </div>
    </div>
  </section>
}

export type DraftChoiceProps = {
  cards: { id: string; title: string; description: string; icon: ReactNode; tag?: string }[]
  selected?: string | null
  choose: (id: string) => void
}

export function DraftChoice({ cards, selected, choose }: DraftChoiceProps) {
  const picked = cards.find(card => card.id === selected)
  if (cards.length === 0) return null

  return <section className="draft-choice" aria-label="工序选牌">
    <div className="draft-choice-heading">
      <h3><Layers3 size={16} aria-hidden="true" />工序选牌</h3>
      <span role="status">{picked ? `已选 ${picked.title}` : '选 1 张加入牌组'}</span>
    </div>
    <div className="draft-choice-grid" style={{ '--draft-columns': cards.length } as CSSProperties}>
      {cards.map(card => {
        const chosen = card.id === picked?.id
        return <button key={card.id} type="button" className="draft-choice-card"
          aria-pressed={chosen} disabled={Boolean(picked)} onClick={() => choose(card.id)}>
          <span className="draft-choice-icon" aria-hidden="true">{chosen ? <Check size={18} /> : card.icon}</span>
          <strong>{card.title}{card.tag && <em className="draft-choice-tag">{card.tag}</em>}</strong>
          <span className="draft-choice-description">{card.description}</span>
        </button>
      })}
    </div>
  </section>
}
