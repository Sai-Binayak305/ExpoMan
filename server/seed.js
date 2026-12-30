import mongoose from 'mongoose'
import { Expense, connect } from './database.js'
import { categories } from '../shared/expenses.js'

const today = new Date()
function dateFor(offset, daysAgo) {
  const year = today.getFullYear()
  const month = today.getMonth() + offset
  const day = Math.max(1, today.getDate() - daysAgo)
  return new Date(Date.UTC(year, month, day)).toISOString().slice(0, 10)
}

const sample = [
  ['Lunch at Olive Bistro', 0, 850, 0],
  ['Uber ride', 2, 320, 0],
  ['Wireless headphones', 1, 2499, 1],
  ['Netflix subscription', 4, 649, 2],
  ['Electricity bill', 3, 1840, 3],
  ['Weekly groceries', 0, 2360, 4],
  ['Petrol', 2, 1800, 6],
  ['Running shoes', 1, 1650, 8],
  ['Movie tickets', 4, 950, 10],
  ['Dinner with friends', 0, 2140, 11],
  ['Internet bill', 3, 899, 14],
  ['Metro card', 2, 1200, 17],
  ['Groceries', 0, 2250, 19],
  ['Concert tickets', 4, 2800, 2, -1],
  ['Supermarket', 0, 4300, 6, -1],
  ['Train tickets', 2, 3700, 12, -1],
  ['Home supplies', 1, 4600, 16, -1],
  ['Utilities', 3, 3200, 21, -1],
]

try {
  await connect()
  if (await Expense.exists({})) {
    console.log('Skipped demo data because this collection already contains expenses.')
  } else {
    await Expense.insertMany(sample.reverse().map(([title, index, amount, days, offset = 0]) => ({
      title, category: categories[index], amountPaise: amount * 100, date: dateFor(offset, days),
    })))
    console.log('Added fictional expenses for this month and last month.')
  }
} catch (error) {
  console.error('Could not load demo data:', error.name)
  process.exitCode = 1
} finally {
  await mongoose.disconnect()
}
