import { Hono } from 'hono'
import { drizzle } from 'drizzle-orm/d1'
import { eq, and, isNull, gt } from 'drizzle-orm'
import { env } from 'cloudflare:workers'
import * as schema from '../database/schema'
import { generateRandomToken, hashSHA256, hashPassword, formatPasswordForStorage, parseStoredPassword, verifyPassword } from '../utils/crypto'

const app = new Hono()

// Request reset token
app.post('/forgot-password', async (c) => {
  const db = drizzle(env.DB, { schema })
  
  try {
    const { email } = await c.req.json()
    
    if (!email || typeof email !== 'string') {
      return c.json({ error: 'Email é obrigatório' }, 400)
    }
    
    // Find active user with this email
    const user = await db.select().from(schema.users)
      .where(and(eq(schema.users.email, email.toLowerCase()), eq(schema.users.active, true)))
      .get()
    
    // Always return success message (security: don't reveal if email exists)
    const genericMessage = 'Se o e-mail estiver cadastrado, prossiga para redefinir a senha.'
    
    if (!user) {
      return c.json({ success: true, message: genericMessage })
    }
    
    // Generate token (32 bytes = 64 hex chars)
    const token = await generateRandomToken(32)
    const tokenHash = await hashSHA256(token)
    
    // Set expiration to 30 minutes from now
    const expiresAt = new Date(Date.now() + 30 * 60 * 1000)
    
    // Save hashed token to database
    await db.insert(schema.passwordResetTokens).values({
      user_id: user.id,
      token_hash: tokenHash,
      expires_at: expiresAt,
    })
    
    // Return the raw token to display (will be shown only once)
    return c.json({ 
      success: true, 
      message: genericMessage,
      recoveryCode: token 
    })
    
  } catch (error) {
    console.error('Forgot password error:', error)
    return c.json({ error: 'Erro interno do servidor' }, 500)
  }
})

// Reset password with token
app.post('/reset-password', async (c) => {
  const db = drizzle(env.DB, { schema })
  
  try {
    const { email, recoveryCode, newPassword } = await c.req.json()
    
    if (!email || !recoveryCode || !newPassword) {
      return c.json({ error: 'Todos os campos são obrigatórios' }, 400)
    }
    
    if (newPassword.length < 6) {
      return c.json({ error: 'A senha deve ter pelo menos 6 caracteres' }, 400)
    }
    
    // Find active user
    const user = await db.select().from(schema.users)
      .where(and(eq(schema.users.email, email.toLowerCase()), eq(schema.users.active, true)))
      .get()
    
    if (!user) {
      return c.json({ error: 'Código de recuperação inválido ou expirado.' }, 400)
    }
    
    // Hash the provided recovery code
    const codeHash = await hashSHA256(recoveryCode)
    
    // Find valid token (not used, not expired)
    const now = new Date()
    const token = await db.select().from(schema.passwordResetTokens)
      .where(and(
        eq(schema.passwordResetTokens.user_id, user.id),
        eq(schema.passwordResetTokens.token_hash, codeHash),
        isNull(schema.passwordResetTokens.used_at),
        gt(schema.passwordResetTokens.expires_at, now)
      ))
      .get()
    
    if (!token) {
      return c.json({ error: 'Código de recuperação inválido ou expirado.' }, 400)
    }
    
    // Hash new password with PBKDF2
    const { hash, salt } = await hashPassword(newPassword)
    const passwordHash = formatPasswordForStorage(hash, salt)
    
    // Update user password
    await db.update(schema.users)
      .set({ password_hash: passwordHash, updated_at: now })
      .where(eq(schema.users.id, user.id))
    
    // Mark token as used
    await db.update(schema.passwordResetTokens)
      .set({ used_at: now })
      .where(eq(schema.passwordResetTokens.id, token.id))
    
    return c.json({ success: true, message: 'Senha atualizada com sucesso.' })
    
  } catch (error) {
    console.error('Reset password error:', error)
    return c.json({ error: 'Erro interno do servidor' }, 500)
  }
})

export const passwordResetRoutes = app
