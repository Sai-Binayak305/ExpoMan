import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { randomUUID } from 'node:crypto'
import mongoose from 'mongoose'
import { app } from '../server/app.js'
import { connect, Expense } from '../server/database.js'

const database = 'expoman_test_' + randomUUID()
let server
let url
before(async () => {
  await connect('mongodb://127.0.0.1:27017/' + database)
  server = app.listen(0, '127.0.0.1')
  await once(server, 'listening')
  url = 'http://127.0.0.1:' + server.address().port + '/api/expenses'
})
after(async () => {
  server?.close()
  if (mongoose.connection.readyState === 1 && mongoose.connection.name === database) {
    await mongoose.connection.dropDatabase()
  }
  await mongoose.disconnect()
})

const example = { title: '  Bus pass  ', amount: '15.75', date: '2026-04-30', category: 'Transport' }

async function send(method, status, body, path = '') {
  const response = await fetch(url + path, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  })
  assert.equal(response.status, status)
  if (status !== 204) return response.json()
}

test('unsupported content types and encodings return 415 before database access', async () => {
  for (const type of ['text/plain', 'application/json; charset=ascii']) {
    const response = await fetch(url, {
      method: 'POST', headers: { 'Content-Type': type }, body: JSON.stringify(example),
    })
    assert.equal(response.status, 415)
    assert.ok((await response.json()).message)
  }
  assert.equal(await Expense.countDocuments(), 0)
})

test('invalid JSON, fields and IDs return errors without writing', async () => {
  await send('POST', 400, '{')
  await send('POST', 413, JSON.stringify({ text: 'x'.repeat(9000) }))
  await send('DELETE', 400, undefined, '/bad-id')
  for (const field of [{ title: ' ' }, { title: 'a'.repeat(81) }, { amount: '-1' },
    { category: { $gt: '' } }, { date: '2026-02-29' }]) {
    const result = await send('POST', 400, { ...example, ...field })
    assert.ok(result.errors[Object.keys(field)[0]])
  }
  assert.equal(await Expense.countDocuments(), 0)
})

test('create, read, sort, edit and delete persist in MongoDB', async () => {
  const first = await send('POST', 201, { ...example, amountPaise: 1 })
  const path = '/' + first._id
  assert.equal(first.title, 'Bus pass')
  assert.equal((await Expense.findById(first._id)).amountPaise, 1575)
  const later = await send('POST', 201, { ...example, date: '2026-05-01' })
  assert.deepEqual(await send('GET', 200), [later, first])
  await send('PUT', 400, { ...example, amount: '0.001' }, path)
  assert.equal((await Expense.findById(first._id)).amountPaise, 1575)
  const updated = await send('PUT', 200, { ...example, amount: '20', category: 'Other' }, path)
  assert.equal(updated.amountPaise, 2000)
  assert.equal((await Expense.findById(first._id)).category, 'Other')
  await send('DELETE', 204, undefined, path)
  assert.equal(await Expense.findById(first._id), null)
  await send('DELETE', 404, undefined, path)
  await send('PUT', 404, example, path)
})

test('MongoDB stores both amount limits and rejects fractional paise', async () => {
  for (const [amount, expected] of [['0.01', 1], ['99999999.99', 9999999999]]) {
    const saved = await send('POST', 201, { ...example, amount })
    const stored = await Expense.findById(saved._id)
    assert.equal(stored.amountPaise, expected)
    stored.amountPaise = 1.5
    await assert.rejects(stored.save(), mongoose.Error.ValidationError)
    assert.equal((await Expense.findById(saved._id)).amountPaise, expected)
  }
})

test('the API distinguishes database outages from unexpected errors without exposing details', async t => {
  const log = t.mock.method(console, 'error', () => {})
  const create = t.mock.method(Expense, 'create')
  for (const [error, status] of [
    [new mongoose.mongo.MongoNetworkError('private connection details'), 503],
    [new TypeError('private implementation details'), 500],
  ]) {
    create.mock.mockImplementationOnce(async () => { throw error })
    const result = await send('POST', status, example)
    assert.ok(result.message)
    assert.doesNotMatch(JSON.stringify(result), /private|stack/i)
  }
  assert.equal(log.mock.callCount(), 2)
})
