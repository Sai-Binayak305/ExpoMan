import React from 'react'
import { ArrowDownRight, ArrowUpRight, Wallet, ReceiptText, ChartNoAxesColumn, Utensils, ShoppingBag, CarFront, Zap, Clapperboard, Shapes } from 'lucide-react'
import { money } from './utils'
import { summarize } from '../../shared/expenses'

export const styles = {
  'Food & Dining': { Icon: Utensils, color: '#7054ed' },
  Shopping: { Icon: ShoppingBag, color: '#f49a42' },
  Transport: { Icon: CarFront, color: '#22bca0' },
  Bills: { Icon: Zap, color: '#5798f4' },
  Entertainment: { Icon: Clapperboard, color: '#eb70a6' },
  Other: { Icon: Shapes, color: '#8790a8' },
}

function Ring({ breakdown, total }) {
  let start = 0
  return <div className="ring">
    <svg viewBox="0 0 120 120" aria-hidden="true">
      <circle cx="60" cy="60" r="50" stroke={total ? 'white' : '#eeeef6'} />
      {breakdown.map(([name, value]) => {
        const size = value / total * 100
        const offset = start
        start += size
        const gap = breakdown.length > 1 ? Math.min(0.55, size / 4) : 0
        return <circle key={name} cx="60" cy="60" r="50" pathLength="100"
          stroke={styles[name].color} strokeDasharray={(size - gap) + ' 100'}
          strokeDashoffset={-offset} />
      })}
    </svg>
    <div><strong>{breakdown.length}</strong>{breakdown.length === 1 ? 'Category' : 'Categories'}</div>
  </div>
}

export default function Summary({ rows, previous }) {
  const { total, average, breakdown } = summarize(rows)
  const change = previous ? (total - previous) / previous * 100 : null
  const Arrow = change > 0 ? ArrowUpRight : ArrowDownRight
  return <section className="summary" aria-label="Monthly summary">
    <article className="balance">
      <svg className="waves" viewBox="0 0 540 280" preserveAspectRatio="none" aria-hidden="true">
        {Array.from({ length: 36 }, (_, i) =>
          <path key={i} d={`M 110 320 C 290 ${280 - i * 7}, 350 ${-80 + i * 11}, 560 ${30 + i * 3}`} />)}
      </svg>
      <h2><Wallet size={20} /> Total spent</h2>
      <strong className="total">{money(total)}</strong>
      <div className="compare">
        {change === null ? 'No expenses last month' : <>
          <b>{change !== 0 && <Arrow size={15} />}{Math.abs(change).toFixed(1)}%</b> vs last month
        </>}
      </div>
      <div className="metrics">
        <div><span><ReceiptText size={16} /> Expenses</span><strong>{rows.length}</strong></div>
        <div><span><ChartNoAxesColumn size={17} /> Avg. expense</span><strong>{money(average)}</strong></div>
      </div>
    </article>
    <article className="panel categories">
      <h2>Spending by category</h2>
      <div className="distribution">
        <Ring breakdown={breakdown} total={total} />
        <div className="legend">
          {!total && <p>Add an expense to see where your money goes.</p>}
          {breakdown.map(([name, value]) => <div key={name}>
            <i style={{ background: styles[name].color }} />{name}
            <strong>{money(value)}</strong>
          </div>)}
        </div>
      </div>
    </article>
  </section>
}
