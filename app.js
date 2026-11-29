import fs from 'node:fs'
import express from 'express'
import cookieParser from 'cookie-parser'
import swaggerUi from 'swagger-ui-express'

import { apiLimiter } from './middleware/rateLimiter.js'
import { authenticateToken } from './middleware/auth.js'
import indexRouter from './routes/index.js'
import authRouter from './routes/auth.js'
import usersRouter from './routes/users.js'
import todosRouter from './routes/todo.js'

const swaggerSpec = JSON.parse(
  fs.readFileSync(new URL('./openApi.json', import.meta.url), 'utf8')
)

const app = express()

app.use(express.json())
app.use(cookieParser())
app.use(apiLimiter)

// Swagger UI documentation
app.use('/doc', swaggerUi.serve, swaggerUi.setup(swaggerSpec))

// Public routes (no access token required)
app.use('/', indexRouter)
app.use('/auth', authRouter)

// Protected routes (valid Bearer access token required)
app.use('/todos', authenticateToken, todosRouter)
app.use('/users', authenticateToken, usersRouter)

export default app