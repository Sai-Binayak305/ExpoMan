import mongoose from 'mongoose'
import { existsSync } from 'node:fs'
import { categories, validDate } from '../shared/expenses.js'

if (existsSync('.env')) process.loadEnvFile()

export function connect(uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/expoman') {
  return mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 })
}

const expenseSchema = new mongoose.Schema({
  title: { type: String, trim: true, required: true, maxlength: 80 },
  amountPaise: { type: Number, required: true, min: 1, max: 9999999999, validate: Number.isSafeInteger },
  category: { type: String, required: true, enum: categories },
  // A calendar date has no time zone. ISO date strings also sort chronologically.
  date: { type: String, required: true, validate: validDate },
}, { versionKey: false, bufferCommands: false })

expenseSchema.index({ date: -1, _id: -1 })
export const Expense = mongoose.model('Expense', expenseSchema)
