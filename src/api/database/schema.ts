import { sqliteTable, text, integer } from "drizzle-orm/sqlite-core"

/**
 * Users table - stores user accounts with email for password recovery
 */
export const users = sqliteTable("users", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  password_hash: text("password_hash").notNull(),
  active: integer("active", { mode: "boolean" }).notNull().default(true),
  created_at: integer("created_at", { mode: "timestamp" }).$defaultFn(() => new Date()),
  updated_at: integer("updated_at", { mode: "timestamp" }).$defaultFn(() => new Date()),
})

/**
 * Password reset tokens table - stores hashed tokens for password recovery
 */
export const passwordResetTokens = sqliteTable("password_reset_tokens", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  user_id: text("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
  token_hash: text("token_hash").notNull(),
  created_at: integer("created_at", { mode: "timestamp" }).$defaultFn(() => new Date()),
  expires_at: integer("expires_at", { mode: "timestamp" }).notNull(),
  used_at: integer("used_at", { mode: "timestamp" }),
})

// Type exports
export type User = typeof users.$inferSelect
export type NewUser = typeof users.$inferInsert
export type PasswordResetToken = typeof passwordResetTokens.$inferSelect
export type NewPasswordResetToken = typeof passwordResetTokens.$inferInsert
