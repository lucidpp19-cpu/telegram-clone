const { randomUUID } = require('crypto')
const BaseError = require('../errors/base.error')
const { pool } = require('../lib/db')
const { CONST } = require('../lib/constants')

const publicUser = (row) => row && ({ ...row, _id: row.id })

class UserController {
  async getContacts(req, res, next) {
    try {
      const { rows } = await pool.query(`SELECT u.*, m.id AS "messageId", m.text AS "lastText", m.status AS "lastStatus", m."createdAt" AS "lastCreatedAt" FROM contact c JOIN "user" u ON u.id = c."contactId" LEFT JOIN LATERAL (SELECT * FROM message WHERE ("senderId"=$1 AND "receiverId"=u.id) OR ("senderId"=u.id AND "receiverId"=$1) ORDER BY "createdAt" DESC LIMIT 1) m ON true WHERE c."userId"=$1 ORDER BY m."createdAt" DESC NULLS LAST`, [req.user.id])
      return res.json({ contacts: rows.map(({ messageId, lastText, lastStatus, lastCreatedAt, ...contact }) => ({ ...publicUser(contact), lastMessage: messageId ? { id: messageId, _id: messageId, text: lastText, status: lastStatus, createdAt: lastCreatedAt } : null })) })
    } catch (error) { next(error) }
  }

  async getMessages(req, res, next) {
    try {
      const { contactId } = req.params
      const { rows } = await pool.query('SELECT * FROM message WHERE ("senderId"=$1 AND "receiverId"=$2) OR ("senderId"=$2 AND "receiverId"=$1) ORDER BY "createdAt" ASC', [req.user.id, contactId])
      await pool.query('UPDATE message SET status=$1 WHERE "senderId"=$2 AND "receiverId"=$3 AND status=$4', [CONST.READ, contactId, req.user.id, CONST.SENT])
      res.json({ messages: rows.map((m) => ({ ...m, _id: m.id, sender: { _id: m.senderId }, receiver: { _id: m.receiverId } })) })
    } catch (error) { next(error) }
  }

  async createMessage(req, res, next) {
    try {
      const { receiver, receiverId, text, image } = req.body
      const target = receiverId || receiver
      if (!target) throw BaseError.BadRequest('Receiver is required')
      const id = randomUUID()
      const { rows } = await pool.query('INSERT INTO message (id, "senderId", "receiverId", text, image) VALUES ($1,$2,$3,$4,$5) RETURNING *', [id, req.user.id, target, text || null, image || null])
      res.status(201).json({ newMessage: { ...rows[0], _id: id }, sender: publicUser(req.user), receiver: publicUser((await pool.query('SELECT * FROM "user" WHERE id=$1', [target])).rows[0]) })
    } catch (error) { next(error) }
  }

  async messageRead(req, res, next) {
    try {
      const ids = (req.body.messages || []).map((m) => m.id || m._id).filter(Boolean)
      if (ids.length) await pool.query('UPDATE message SET status=$1 WHERE id = ANY($2::text[]) AND ("senderId"=$3 OR "receiverId"=$3)', [CONST.READ, ids, req.user.id])
      res.json({ messages: [] })
    } catch (error) { next(error) }
  }

  async createContact(req, res, next) {
    try {
      const { email } = req.body
      const contact = (await pool.query('SELECT * FROM "user" WHERE email=$1', [email])).rows[0]
      if (!contact) throw BaseError.BadRequest('User with this email does not exist')
      if (contact.id === req.user.id) throw BaseError.BadRequest('You cannot add yourself as a contact')
      await pool.query('INSERT INTO contact (id,"userId","contactId") VALUES ($1,$2,$3) ON CONFLICT DO NOTHING', [randomUUID(), req.user.id, contact.id])
      await pool.query('INSERT INTO contact (id,"userId","contactId") VALUES ($1,$2,$3) ON CONFLICT DO NOTHING', [randomUUID(), contact.id, req.user.id])
      res.status(201).json({ contact: publicUser(contact) })
    } catch (error) { next(error) }
  }

  async createReaction(req, res, next) { try { const { rows } = await pool.query('UPDATE message SET reaction=$1,"updatedAt"=now() WHERE id=$2 AND ("senderId"=$3 OR "receiverId"=$3) RETURNING *', [req.body.reaction, req.body.messageId, req.user.id]); res.json({ updatedMessage: rows[0] }) } catch (error) { next(error) } }
  async updateProfile(req, res, next) { try { const allowed = ['firstName','lastName','bio','avatar','muted','notificationSound','sendingSound']; const values = allowed.filter((key) => req.body[key] !== undefined); if (values.length) await pool.query(`UPDATE "user" SET ${values.map((key, i) => `"${key}"=$${i + 1}`).join(',')},"updatedAt"=now() WHERE id=$${values.length + 1}`, [...values.map((key) => req.body[key]), req.user.id]); res.json({ message: 'Profile updated successfully' }) } catch (error) { next(error) } }
  async updateMessage(req, res, next) { try { const { rows } = await pool.query('UPDATE message SET text=$1,"updatedAt"=now() WHERE id=$2 AND "senderId"=$3 RETURNING *', [req.body.text, req.params.messageId, req.user.id]); res.json({ updatedMessage: rows[0] }) } catch (error) { next(error) } }
  async updateEmail(req, res, next) { try { const { rows } = await pool.query('UPDATE "user" SET email=$1,"updatedAt"=now() WHERE id=$2 RETURNING *', [req.body.email, req.user.id]); res.json({ user: publicUser(rows[0]) }) } catch (error) { next(error) } }
  async deleteUser(req, res, next) { try { await pool.query('DELETE FROM "user" WHERE id=$1', [req.user.id]); res.json({ message: 'User deleted successfully' }) } catch (error) { next(error) } }
  async deleteMessage(req, res, next) { try { const { rows } = await pool.query('DELETE FROM message WHERE id=$1 AND "senderId"=$2 RETURNING *', [req.params.messageId, req.user.id]); res.json({ deletedMessage: rows[0] }) } catch (error) { next(error) } }
  async sendOtp(req, res, next) { res.status(501).json({ message: 'Use Better Auth email/password sign-up' }) }
}
module.exports = new UserController()
