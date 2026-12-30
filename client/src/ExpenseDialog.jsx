import React, { useEffect, useRef, useState } from 'react'
import { Trash2, X } from 'lucide-react'
import { categories, validateExpense } from '../../shared/expenses'
import { money, request } from './utils'

export default function ExpenseDialog({ mode, item, defaultDate, onClose, onComplete }) {
  const ref = useRef(null)
  const deleting = mode === 'delete'
  const heading = { add: 'Add expense', edit: 'Edit expense', delete: 'Delete expense?' }[mode]
  const [errors, setErrors] = useState({})
  const [busy, setBusy] = useState(false)
  useEffect(() => { ref.current.showModal() }, [])

  async function submit(event) {
    event.preventDefault()
    const data = Object.fromEntries(new FormData(event.currentTarget))
    if (!deleting) {
      const problems = validateExpense(data)
      setErrors(problems)
      if (Object.keys(problems).length) return
    }
    setBusy(true)
    try {
      const saved = deleting
        ? await request('DELETE', item._id)
        : await request(item ? 'PUT' : 'POST', item?._id, data)
      onComplete(saved)
    } catch (error) {
      setErrors({ message: error.message })
      setBusy(false)
    }
  }

  return <dialog ref={ref} aria-labelledby="dialog-title" onCancel={event => {
    event.preventDefault()
    if (!busy) onClose()
  }}>
    <form noValidate onSubmit={submit}>
      <div className="dialog-heading">
        <h2 id="dialog-title">{heading}</h2>
        <button type="button" className="icon" aria-label="Close" disabled={busy} onClick={onClose}><X /></button>
      </div>
      {deleting ? <p>Remove <strong>{item.title}</strong> ({money(item.amountPaise)})? This cannot be undone.</p> :
        <>
          <label>Description
            <input name="title" placeholder="e.g. Lunch with friends" maxLength={80} defaultValue={item?.title} required />
            {errors.title && <small>{errors.title}</small>}
          </label>
          <label>Amount (₹)
            <input name="amount" inputMode="decimal" placeholder="0.00"
              defaultValue={item ? (item.amountPaise / 100).toFixed(2) : ''} required />
            {errors.amount && <small>{errors.amount}</small>}
          </label>
          <label>Category
            <select name="category" defaultValue={item?.category || ''} required>
              <option value="" disabled>Select category</option>
              {categories.map(name => <option key={name}>{name}</option>)}
            </select>
            {errors.category && <small>{errors.category}</small>}
          </label>
          <label>Date
            <input name="date" type="date" defaultValue={item?.date || defaultDate} required />
            {errors.date && <small>{errors.date}</small>}
          </label>
        </>}
      {errors.message && <small role="alert">{errors.message}</small>}
      <div className="actions">
        <button type="button" disabled={busy} onClick={onClose}>Cancel</button>
        <button className={deleting ? 'danger' : 'primary'} disabled={busy}>
          {deleting && <Trash2 size={16} />}
          {busy ? 'Working…' : deleting ? 'Delete' : item ? 'Save changes' : heading}
        </button>
      </div>
    </form>
  </dialog>
}
