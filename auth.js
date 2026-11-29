import { Router } from 'express'
import jwt from 'jsonwebtoken'
import { ACCESS_TOKEN_SECRET, REFRESH_TOKEN_SECRET } from '../middleware/auth.js'
import { authLimiter } from '../middleware/rateLimiter.js'

const router = Router()

// Demo in-memory credentials (replace with your users service / password hashing if needed)
const demoUsers = [
  { id: '7c9e6679-7425-40de-944b-e07fc1f90ae7', username: 'admin', password: 'password123' }
]

// Active refresh token allowlist (invalidated on logout)
const activeRefreshTokens = new Set()

const COOKIE_OPTIONS = {
  httpOnly: true,
  sameSite: 'strict',
  secure: process.env.NODE_ENV === 'production',
  maxAge: 7 * 24 * 60 * 60 * 1000 // 7 days in ms
}

function generateAccessToken(user) {
  return jwt.sign(
    { sub: user.id, username: user.username },
    ACCESS_TOKEN_SECRET,
    { expiresIn: '15m' }
  )
}

function generateRefreshToken(user) {
  return jwt.sign(
    { sub: user.id, username: user.username },
    REFRESH_TOKEN_SECRET,
    { expiresIn: '7d' }
  )
}

// POST /auth/login
router.post('/login', authLimiter, (req, res) => {
  const { username, password } = req.body

  if (!username || !password) {
    return res.status(400).json({ error: 'Username and password are required' })
  }

  const user = demoUsers.find(
    (u) => u.username === username && u.password === password
  )

  if (!user) {
    return res.status(401).json({ error: 'Invalid credentials' })
  }

  const accessToken = generateAccessToken(user)
  const refreshToken = generateRefreshToken(user)

  activeRefreshTokens.add(refreshToken)
  res.cookie('refreshToken', refreshToken, COOKIE_OPTIONS)

  return res.status(200).json({
    accessToken,
    tokenType: 'Bearer',
    expiresIn: 900
  })
})

// POST /auth/refresh
router.post('/refresh', authLimiter, (req, res) => {
  const refreshToken = req.cookies?.refreshToken

  if (!refreshToken) {
    return res.status(401).json({ error: 'Refresh token cookie missing' })
  }

  if (!activeRefreshTokens.has(refreshToken)) {
    return res.status(403).json({ error: 'Refresh token has been revoked' })
  }

  jwt.verify(refreshToken, REFRESH_TOKEN_SECRET, (err, payload) => {
    if (err) {
      activeRefreshTokens.delete(refreshToken)
      return res.status(403).json({ error: 'Invalid or expired refresh token' })
    }

    const accessToken = generateAccessToken({
      id: payload.sub,
      username: payload.username
    })

    return res.status(200).json({
      accessToken,
      tokenType: 'Bearer',
      expiresIn: 900
    })
  })
})

// POST /auth/logout
router.post('/logout', (req, res) => {
  const refreshToken = req.cookies?.refreshToken

  if (refreshToken) {
    activeRefreshTokens.delete(refreshToken)
  }

  res.clearCookie('refreshToken', {
    httpOnly: true,
    sameSite: 'strict',
    secure: process.env.NODE_ENV === 'production'
  })

  return res.status(200).json({ message: 'Logged out successfully' })
})

export default router