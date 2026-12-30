import React, { useState } from 'react'
import { ChevronDown, ChevronLeft, ChevronRight, Search, ListFilter, Pencil, Trash2, ReceiptText } from 'lucide-react'
import { categories } from '../../shared/expenses'
import { styles } from './Summary'
import { formatDate, money } from './utils'

const pageSize = 8

export default function ExpenseTable({ rows, all, search, setSearch, category, setCategory, clearFilters, open }) {
  const [page, setPage] = useState(0)
  const start = page * pageSize
  const filtered = Boolean(category || search)
  return <section className="panel list">
    <div className="list-heading">
      <h2>{all ? 'Expense history' : 'Recent expenses'}</h2>
      <label className="control search"><Search />
        <input type="search" placeholder="Search expenses…" aria-label="Search expenses" value={search}
          onChange={e => { setPage(0); setSearch(e.target.value) }} />
      </label>
      <label className="control filter"><ListFilter />
        <select value={category} aria-label="Filter by category" onChange={e => { setPage(0); setCategory(e.target.value) }}>
          <option value="">All categories</option>
          {categories.map(name => <option key={name}>{name}</option>)}
        </select>
        <ChevronDown />
      </label>
    </div>
    {rows.length ? <>
      <table>
        <thead><tr><th>Description</th><th>Category</th><th>Date</th><th>Amount</th><th>Actions</th></tr></thead>
        <tbody>{rows.slice(start, start + pageSize).map(row => {
          const { Icon, color } = styles[row.category]
          return <tr key={row._id} style={{ '--color': color }}>
            <td><div className="description"><span><Icon /></span>{row.title}</div></td>
            <td><span className="tag">{row.category}</span></td>
            <td>{formatDate(row.date)}</td>
            <td>{money(row.amountPaise)}</td>
            <td>
              <button className="icon" title="Edit" aria-label={'Edit ' + row.title} onClick={() => open({ mode: 'edit', item: row })}><Pencil /></button>
              <button className="icon remove" title="Delete" aria-label={'Delete ' + row.title} onClick={() => open({ mode: 'delete', item: row })}><Trash2 /></button>
            </td>
          </tr>
        })}</tbody>
      </table>
      <footer>
        {start + 1}–{Math.min(start + pageSize, rows.length)} of {rows.length} expenses
        <button aria-label="Previous page" disabled={!page} onClick={() => setPage(page - 1)}><ChevronLeft /></button>
        <button aria-label="Next page" disabled={start + pageSize >= rows.length} onClick={() => setPage(page + 1)}><ChevronRight /></button>
      </footer>
    </> : <div className="empty">
      <ReceiptText size={36} />
      <strong>{filtered ? 'No matching expenses' : 'No expenses yet'}</strong>
      {filtered ? <button onClick={() => { setPage(0); clearFilters() }}>Clear filters</button> :
        <button onClick={() => open({ mode: 'add' })}>Add your first expense</button>}
    </div>}
  </section>
}
