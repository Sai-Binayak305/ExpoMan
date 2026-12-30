export const categories = ['Food & Dining', 'Shopping', 'Transport', 'Bills', 'Entertainment', 'Other']

export function validDate(date) {
  if (typeof date !== 'string' || !/^[1-9]\d{3}-\d{2}-\d{2}$/.test(date)) return false
  const parsed = new Date(date)
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === date
}

// Parse decimal text directly so rounding a floating point number can't change the amount.
export function toPaise(amount) {
  if (typeof amount !== 'string' || !/^\d{1,8}(\.\d{1,2})?$/.test(amount)) return null
  const [rupees, fraction = ''] = amount.split('.')
  return Number(rupees) * 100 + Number(fraction.padEnd(2, '0'))
}

export function validateExpense(input) {
  const { title, amount, category, date } = input ?? {}
  const errors = {}
  if (typeof title !== 'string' || !title.trim() || title.trim().length > 80) {
    errors.title = 'Enter a description between 1 and 80 characters.'
  }
  if (!toPaise(amount)) errors.amount = 'Enter ₹0.01 to ₹9,99,99,999.99 with up to two decimal places.'
  if (!categories.includes(category)) errors.category = 'Choose a category.'
  if (!validDate(date)) errors.date = 'Choose a valid date.'
  return errors
}

export function summarize(expenses) {
  const totals = new Map()
  let total = 0
  for (const { category, amountPaise } of expenses) {
    total += amountPaise
    totals.set(category, (totals.get(category) || 0) + amountPaise)
  }
  return {
    total,
    breakdown: [...totals.entries()].sort((a, b) => b[1] - a[1]),
    average: expenses.length ? Math.round(total / expenses.length) : 0,
  }
}
