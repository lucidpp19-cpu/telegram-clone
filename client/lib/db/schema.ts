import { boolean, text, timestamp, pgTable, unique } from 'drizzle-orm/pg-core'

export const user = pgTable('user', {
  id: text('id').primaryKey(), name: text('name').notNull(), email: text('email').notNull().unique(),
  emailVerified: boolean('emailVerified').notNull().default(false), image: text('image'),
  createdAt: timestamp('createdAt').notNull().defaultNow(), updatedAt: timestamp('updatedAt').notNull().defaultNow(),
  firstName: text('firstName'), lastName: text('lastName'), bio: text('bio'), avatar: text('avatar'),
  muted: boolean('muted').notNull().default(false), notificationSound: text('notificationSound').default('notification.mp3'), sendingSound: text('sendingSound').default('sending.mp3'),
})
export const session = pgTable('session', { id: text('id').primaryKey(), expiresAt: timestamp('expiresAt').notNull(), token: text('token').notNull().unique(), createdAt: timestamp('createdAt').notNull().defaultNow(), updatedAt: timestamp('updatedAt').notNull().defaultNow(), ipAddress: text('ipAddress'), userAgent: text('userAgent'), userId: text('userId').notNull() })
export const account = pgTable('account', { id: text('id').primaryKey(), accountId: text('accountId').notNull(), providerId: text('providerId').notNull(), userId: text('userId').notNull(), accessToken: text('accessToken'), refreshToken: text('refreshToken'), idToken: text('idToken'), accessTokenExpiresAt: timestamp('accessTokenExpiresAt'), refreshTokenExpiresAt: timestamp('refreshTokenExpiresAt'), scope: text('scope'), password: text('password'), createdAt: timestamp('createdAt').notNull().defaultNow(), updatedAt: timestamp('updatedAt').notNull().defaultNow() })
export const verification = pgTable('verification', { id: text('id').primaryKey(), identifier: text('identifier').notNull(), value: text('value').notNull(), expiresAt: timestamp('expiresAt').notNull(), createdAt: timestamp('createdAt').notNull().defaultNow(), updatedAt: timestamp('updatedAt').notNull().defaultNow() })
export const contact = pgTable('contact', { id: text('id').primaryKey(), userId: text('userId').notNull(), contactId: text('contactId').notNull(), createdAt: timestamp('createdAt').notNull().defaultNow() }, (t) => [unique().on(t.userId, t.contactId)])
export const message = pgTable('message', { id: text('id').primaryKey(), senderId: text('senderId').notNull(), receiverId: text('receiverId').notNull(), text: text('text'), image: text('image'), status: text('status').notNull().default('sent'), reaction: text('reaction'), createdAt: timestamp('createdAt').notNull().defaultNow(), updatedAt: timestamp('updatedAt').notNull().defaultNow() })
