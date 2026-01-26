import { Hono } from 'hono'
import { drizzle } from 'drizzle-orm/d1'
import { eq, and } from 'drizzle-orm'
import { env } from 'cloudflare:workers'
import * as schema from '../database/schema'
import { parseStoredPassword, verifyPassword } from '../utils/crypto'

const app = new Hono()

// Login
app.post('/login', async (c) => {
  const db = drizzle(env.DB, { schema })
  
  try {
    const { email, password } = await c.req.json()
    
    if (!email || !password) {
      return c.json({ error: 'Email e senha são obrigatórios' }, 400)
    }
    
    // Find active user with this email
    const user = await db.select().from(schema.users)
      .where(and(eq(schema.users.email, email.toLowerCase().trim()), eq(schema.users.active, true)))
      .get()
    
    if (!user) {
      return c.json({ error: 'Email ou senha inválidos' }, 401)
    }
    
    // Parse stored password hash
    const stored = parseStoredPassword(user.password_hash)
    if (!stored) {
      return c.json({ error: 'Email ou senha inválidos' }, 401)
    }
    
    // Verify password
    const isValid = await verifyPassword(password, stored.hash, stored.salt)
    if (!isValid) {
      return c.json({ error: 'Email ou senha inválidos' }, 401)
    }
    
    // Generate simple session token (in production, use JWT or proper session management)
    const sessionToken = crypto.randomUUID()
    
    return c.json({ 
      success: true,
      token: sessionToken,
      user: {
        id: user.id,
        name: user.name,
        email: user.email
      }
    })
    
  } catch (error) {
    console.error('Login error:', error)
    return c.json({ error: 'Erro interno do servidor' }, 500)
  }
})

export const authRoutes = app
