import { execFileSync } from 'node:child_process'
import { app } from '../server/app.js'
import { connect } from '../server/database.js'

if (!/^mongodb:\/\/127\.0\.0\.1:27017\/expoman_ui_[a-f0-9-]+$/.test(process.env.MONGODB_URI)) {
  throw new Error('Browser tests require a temporary local database.')
}
execFileSync(process.execPath, ['server/seed.js'])
await connect()
app.listen(5199, '127.0.0.1')
