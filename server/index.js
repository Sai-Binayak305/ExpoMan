import { connect } from './database.js'
import { app } from './app.js'

const port = Number(process.env.PORT || 5000)
try {
  await connect()
  const server = app.listen(port, '127.0.0.1', () => console.log('ExpoMan listening on http://127.0.0.1:' + port))
  server.on('error', error => {
    console.error('Could not start server:', error.code)
    process.exit(1)
  })
} catch {
  console.error('MongoDB connection failed. Check MONGODB_URI and make sure MongoDB is running.')
  process.exitCode = 1
}
