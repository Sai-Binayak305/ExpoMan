import { test } from 'node:test'
import assert from 'node:assert/strict'
import { summarize, toPaise, validDate, validateExpense } from '../shared/expenses.js'
import { shiftMonth } from '../client/src/utils.js'

test('decimal conversion preserves paise and rejects ambiguous or out-of-range inputs', () => {
  assert.equal(toPaise('0.01'), 1)
  assert.equal(toPaise('9.9'), 990)
  assert.equal(toPaise('19.99'), 1999)
  assert.equal(toPaise('99999999.99'), 9999999999)
  for (const amount of ['0', '-1', '1e3', '1.005', '100000000', 10, {}, '1,234', '']) {
    assert.ok(validateExpense({ amount }).amount)
  }
})

test('ISO dates must exist and months cross year boundaries', () => {
  assert.equal(validDate('2024-02-29'), true)
  for (const invalid of ['2025-02-29', '2026-04-31', '2026-13-01', null]) {
    assert.equal(validDate(invalid), false)
  }
  assert.equal(shiftMonth('2026-01', -1), '2025-12')
  assert.equal(shiftMonth('2025-12', 1), '2026-01')
})

test('totals and category ranking use integers, including empty months', () => {
  assert.deepEqual(summarize([]), { total: 0, breakdown: [], average: 0 })
  const inputs = [
    { category: 'Food & Dining', amountPaise: 10 },
    { category: 'Bills', amountPaise: 25 },
    { category: 'Food & Dining', amountPaise: 20 },
  ]
  assert.deepEqual(summarize(inputs), {
    total: 55, average: 18, breakdown: [['Food & Dining', 30], ['Bills', 25]],
  })
})
