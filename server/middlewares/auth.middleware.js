const BaseError = require('../errors/base.error')
const jwt = require('jsonwebtoken')
const { pool } = require('../lib/db')

module.exports = async function authMiddleware(req, res, next) {
  try {
    const authorization = req.headers.authorization
    const token = authorization?.split(' ')[1]
    if (!token) return next(BaseError.Unauthorized())
    const { userId } = jwt.verify(token, process.env.JWT_SECRET || process.env.BETTER_AUTH_SECRET)
    if (!userId) return next(BaseError.Unauthorized())
    const { rows } = await pool.query('SELECT * FROM "user" WHERE id=$1', [userId])
    if (!rows[0]) return next(BaseError.Unauthorized())
    req.user = { ...rows[0], _id: rows[0].id }
    next()
  } catch (error) { next(BaseError.Unauthorized()) }
}
