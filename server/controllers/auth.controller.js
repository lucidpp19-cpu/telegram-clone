const { randomUUID } = require('crypto')
const jwt = require('jsonwebtoken')
const { pool } = require('../lib/db')
const BaseError = require('../errors/base.error')

class AuthController {
  async login(req, res, next) {
    try {
      const email = String(req.body.email || '').trim().toLowerCase()
      if (!email) throw BaseError.BadRequest('Email is required')
      let { rows } = await pool.query('SELECT * FROM "user" WHERE email=$1', [email])
      if (!rows[0]) {
        const id = randomUUID()
        const created = await pool.query('INSERT INTO "user" (id,name,email,"emailVerified") VALUES ($1,$2,$3,true) RETURNING *', [id, email.split('@')[0], email])
        rows = created.rows
      }
      const token = jwt.sign({ userId: rows[0].id }, process.env.JWT_SECRET || process.env.BETTER_AUTH_SECRET, { expiresIn: '7d' })
      res.json({ user: { ...rows[0], _id: rows[0].id }, token })
    } catch (error) { next(error) }
  }
  async verify(req, res, next) { return this.login(req, res, next) }
}
module.exports = new AuthController()
