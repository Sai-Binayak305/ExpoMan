import React, { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { CalendarDays, ChevronLeft, ChevronRight, Download, LayoutDashboard, Plus, ReceiptText, Wallet } from 'lucide-react'
import '@fontsource-variable/inter'
import './style.css'
import Summary from './Summary'
import ExpenseTable, { pageSize } from './ExpenseTable'
import ExpenseDialog from './ExpenseDialog'
import { formatDate, shiftMonth, localDate, request, exportCsv } from './utils'
import { summarize } from '../../shared/expenses'

function App() {
  const today = localDate()
  const [all, setAll] = useState(false)
  const [month, setMonth] = useState(today.slice(0, 7))
  const [expenses, setExpenses] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [dialog, setDialog] = useState(null)
  const [notice, setNotice] = useState('')
  const [search, setSearch] = useState('')
  const [category, setCategory] = useState('')
  const [page, setPage] = useState(0)

  async function load() {
    setLoading(true)
    setError('')
    try {
      setExpenses(await request())
    } catch (error) {
      setError(error.message)
    } finally {
      setLoading(false)
    }
  }
  useEffect(() => { load() }, [])
  useEffect(() => {
    if (!notice) return
    const timer = setTimeout(() => setNotice(''), 2600)
    return () => clearTimeout(timer)
  }, [notice])

  function clearFilters() {
    setPage(0)
    setSearch('')
    setCategory('')
  }

  function navigate(showAll, period = month) {
    clearFilters()
    setAll(showAll)
    setMonth(period)
  }

  function complete(saved) {
    const remaining = expenses.filter(row => row._id !== dialog.item?._id)
    if (saved) {
      remaining.push(saved)
      remaining.sort((a, b) => b.date.localeCompare(a.date) || b._id.localeCompare(a._id))
      const period = saved.date.slice(0, 7)
      navigate(all, period)
      // An edit can move an expense to another page when the list is re-sorted.
      const visible = all ? remaining : remaining.filter(row => row.date.startsWith(period))
      setPage(Math.floor(visible.indexOf(saved) / pageSize))
    } else if (page > 0 && rows.length === page * pageSize + 1) {
      setPage(page - 1)
    }
    setExpenses(remaining)
    setNotice({ add: 'Expense added', edit: 'Expense updated', delete: 'Expense deleted' }[dialog.mode])
    setDialog(null)
  }

  const periodRows = all ? expenses : expenses.filter(row => row.date.startsWith(month))
  const lastMonth = shiftMonth(month, -1)
  const previous = summarize(expenses.filter(row => row.date.startsWith(lastMonth))).total
  const rows = periodRows.filter(row =>
    (!category || row.category === category) && row.title.toLowerCase().includes(search.trim().toLowerCase()))

  return <>
    <header><div className="wrap topbar">
      <div className="brand"><span><Wallet size={23} /></span>ExpoMan</div>
      <nav>
        <button aria-pressed={!all} onClick={() => navigate(false)}><LayoutDashboard /> Overview</button>
        <button aria-pressed={all} onClick={() => navigate(true)}><ReceiptText /> All expenses</button>
      </nav>
      <button className="export" onClick={() => exportCsv(rows, all ? 'all' : month)}
        disabled={loading || !!error || !rows.length} title="Download filtered expenses"><Download /> Export CSV</button>
    </div></header>
    <main className="wrap">
      <div className="toolbar">
        <h1>{all ? 'All expenses' : 'Overview'}</h1>
        {!all && <div className="month">
          <button className="icon" aria-label="Previous month" disabled={month === '1000-01'} onClick={() => navigate(false, lastMonth)}><ChevronLeft /></button>
          <label><CalendarDays />{formatDate(month + '-01', false)}
            <input type="month" aria-label="Select month" min="1000-01" max="9999-12" value={month}
              onChange={e => { if (/^[1-9]\d{3}-\d{2}$/.test(e.target.value)) navigate(false, e.target.value) }} />
          </label>
          <button className="icon" aria-label="Next month" disabled={month === '9999-12'} onClick={() => navigate(false, shiftMonth(month, 1))}><ChevronRight /></button>
        </div>}
        <button className="primary" disabled={loading || !!error} onClick={() => setDialog({ mode: 'add' })}><Plus /> Add expense</button>
      </div>
      {loading ? <p role="status">Loading expenses…</p> : error ?
        <div className="panel empty" role="alert">{error}<button onClick={load}>Retry</button></div> :
        <>
          {!all && <Summary rows={periodRows} previous={previous} />}
          <ExpenseTable page={page} setPage={setPage}
            all={all} rows={rows} search={search} category={category} setSearch={setSearch} setCategory={setCategory}
            clearFilters={clearFilters} open={setDialog} />
        </>}
    </main>
    {dialog && <ExpenseDialog {...dialog} onClose={() => setDialog(null)} onComplete={complete}
      defaultDate={all || today.startsWith(month) ? today : month + '-01'} />}
    {notice && <div role="status" className="toast">{notice}</div>}
  </>
}

createRoot(document.getElementById('root')).render(<App />)
