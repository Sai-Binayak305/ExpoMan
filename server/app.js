import express from 'express'
import mongoose from 'mongoose'
import { fileURLToPath } from 'node:url'
import { Expense } from './database.js'
import { validateExpense, toPaise } from '../shared/expenses.js'

export const app = express()
app.use(express.json({ limit: '8kb' }))

function parseExpense(req, res, next) {
  if (!req.is('application/json')) {
    return res.status(415).json({ message: 'Send the expense as application/json.' })
  }
  const errors = validateExpense(req.body)
  if (Object.keys(errors).length) return res.status(400).json({ message: 'Check the expense details.', errors })
  const { title, amount, category, date } = req.body
  req.expense = { title: title.trim(), amountPaise: toPaise(amount), category, date }
  next()
}

app.param('id', (req, res, next, id) => {
  if (!mongoose.isObjectIdOrHexString(id)) return res.status(400).json({ message: 'Invalid expense ID.' })
  next()
})

app.get('/api/expenses', async (req, res) => {
  res.json(await Expense.find().sort({ date: -1, _id: -1 }).lean())
})

app.post('/api/expenses', parseExpense, async (req, res) => {
  res.status(201).json(await Expense.create(req.expense))
})

app.put('/api/expenses/:id', parseExpense, async (req, res) => {
  const updated = await Expense.findByIdAndUpdate(req.params.id, req.expense, {
    returnDocument: 'after', runValidators: true,
  })
  if (!updated) return res.status(404).json({ message: 'Expense no longer exists.' })
  res.json(updated)
})

app.delete('/api/expenses/:id', async (req, res) => {
  const removed = await Expense.findByIdAndDelete(req.params.id)
  if (!removed) return res.status(404).json({ message: 'Expense no longer exists.' })
  res.sendStatus(204)
})

app.use('/api', (req, res) => res.status(404).json({ message: 'Unknown API route.' }))
app.use(express.static(fileURLToPath(new URL('../client/dist', import.meta.url))))

app.use((error, req, res, next) => {
  if (res.headersSent) return next(error)
  if (error.status === 415) return res.status(415).json({ message: 'Unsupported encoding. Send UTF-8 JSON.' })
  if (error.type === 'entity.parse.failed') return res.status(400).json({ message: 'Invalid JSON.' })
  if (error.type === 'entity.too.large') return res.status(413).json({ message: 'Request too large.' })
  if (error instanceof mongoose.Error.ValidationError) {
    return res.status(400).json({ message: 'Invalid expense details.' })
  }
  console.error('Expense request failed:', error.name)
  if (error instanceof mongoose.mongo.MongoNetworkError ||
      error instanceof mongoose.mongo.MongoServerSelectionError ||
      error instanceof mongoose.Error.MongooseServerSelectionError ||
      error instanceof mongoose.mongo.MongoNotConnectedError) {
    return res.status(503).json({ message: 'Could not access expenses. Check MongoDB and try again.' })
  }
  res.status(500).json({ message: 'An unexpected server error occurred. Please try again.' })
})
