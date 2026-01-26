import { Hono } from 'hono'
import { drizzle } from 'drizzle-orm/d1'
import { eq, not } from 'drizzle-orm'
import { env } from 'cloudflare:workers'
import * as schema from '../database/schema'
import { hashPassword, formatPasswordForStorage } from '../utils/crypto'

const app = new Hono()

// Setup admin (initial setup)
app.post('/setup-admin', async (c) => {
  const db = drizzle(env.DB, { schema })
  
  try {
    const { name, email, password } = await c.req.json()
    
    // Validate inputs
    if (!name || !email || !password) {
      return c.json({ error: 'Nome, email e senha são obrigatórios' }, 400)
    }
    
    if (password.length < 6) {
      return c.json({ error: 'A senha deve ter pelo menos 6 caracteres' }, 400)
    }
    
    // Check if email is valid
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(email)) {
      return c.json({ error: 'Formato de email inválido' }, 400)
    }
    
    // Check if any users exist (setup should only work on first use)
    const existingUsers = await db.select().from(schema.users).limit(1)
    if (existingUsers.length > 0) {
      return c.json({ error: 'O sistema já foi configurado' }, 400)
    }
    
    // Hash password
    const { hash, salt } = await hashPassword(password)
    const passwordHash = formatPasswordForStorage(hash, salt)
    
    // Create admin user
    await db.insert(schema.users).values({
      name: name.trim(),
      email: email.toLowerCase().trim(),
      password_hash: passwordHash,
      active: true
    })
    
    return c.json({ success: true })
    
  } catch (error: unknown) {
    console.error('Setup admin error:', error)
    if (error instanceof Error && error.message?.includes('UNIQUE')) {
      return c.json({ error: 'Este email já está cadastrado' }, 400)
    }
    return c.json({ error: 'Erro interno do servidor' }, 500)
  }
})

// List all users
app.get('/admin/users', async (c) => {
  const db = drizzle(env.DB, { schema })
  
  try {
    const users = await db.select({
      id: schema.users.id,
      name: schema.users.name,
      email: schema.users.email,
      active: schema.users.active,
      created_at: schema.users.created_at
    }).from(schema.users)
    
    return c.json({ users })
    
  } catch (error) {
    console.error('List users error:', error)
    return c.json({ error: 'Erro ao listar usuários' }, 500)
  }
})

// Create user
app.post('/admin/users', async (c) => {
  const db = drizzle(env.DB, { schema })
  
  try {
    const { name, email, password, active = true } = await c.req.json()
    
    // Validate inputs
    if (!name || !email || !password) {
      return c.json({ error: 'Nome, email e senha são obrigatórios' }, 400)
    }
    
    if (password.length < 6) {
      return c.json({ error: 'A senha deve ter pelo menos 6 caracteres' }, 400)
    }
    
    // Check if email is valid
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(email)) {
      return c.json({ error: 'Formato de email inválido' }, 400)
    }
    
    // Check if email already exists
    const existing = await db.select().from(schema.users)
      .where(eq(schema.users.email, email.toLowerCase().trim()))
      .get()
    
    if (existing) {
      return c.json({ error: 'Este email já está cadastrado' }, 400)
    }
    
    // Hash password
    const { hash, salt } = await hashPassword(password)
    const passwordHash = formatPasswordForStorage(hash, salt)
    
    // Create user
    await db.insert(schema.users).values({
      name: name.trim(),
      email: email.toLowerCase().trim(),
      password_hash: passwordHash,
      active
    })
    
    return c.json({ success: true })
    
  } catch (error: unknown) {
    console.error('Create user error:', error)
    if (error instanceof Error && error.message?.includes('UNIQUE')) {
      return c.json({ error: 'Este email já está cadastrado' }, 400)
    }
    return c.json({ error: 'Erro interno do servidor' }, 500)
  }
})

// Update user
app.put('/admin/users/:id', async (c) => {
  const db = drizzle(env.DB, { schema })
  const userId = c.req.param('id')
  
  try {
    const { name, email, password, active } = await c.req.json()
    
    // Validate inputs
    if (!name || !email) {
      return c.json({ error: 'Nome e email são obrigatórios' }, 400)
    }
    
    // Check if email is valid
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(email)) {
      return c.json({ error: 'Formato de email inválido' }, 400)
    }
    
    // Check if user exists
    const user = await db.select().from(schema.users)
      .where(eq(schema.users.id, userId))
      .get()
    
    if (!user) {
      return c.json({ error: 'Usuário não encontrado' }, 404)
    }
    
    // Check if email is already used by another user
    const emailConflict = await db.select().from(schema.users)
      .where(eq(schema.users.email, email.toLowerCase().trim()))
      .get()
    
    if (emailConflict && emailConflict.id !== userId) {
      return c.json({ error: 'Este email já está cadastrado' }, 400)
    }
    
    // Build update data
    const updateData: Partial<schema.User> = {
      name: name.trim(),
      email: email.toLowerCase().trim(),
      active: active ?? user.active,
      updated_at: new Date()
    }
    
    // If password provided, hash it
    if (password) {
      if (password.length < 6) {
        return c.json({ error: 'A senha deve ter pelo menos 6 caracteres' }, 400)
      }
      const { hash, salt } = await hashPassword(password)
      updateData.password_hash = formatPasswordForStorage(hash, salt)
    }
    
    // Update user
    await db.update(schema.users)
      .set(updateData)
      .where(eq(schema.users.id, userId))
    
    return c.json({ success: true })
    
  } catch (error: unknown) {
    console.error('Update user error:', error)
    if (error instanceof Error && error.message?.includes('UNIQUE')) {
      return c.json({ error: 'Este email já está cadastrado' }, 400)
    }
    return c.json({ error: 'Erro interno do servidor' }, 500)
  }
})

// Delete user
app.delete('/admin/users/:id', async (c) => {
  const db = drizzle(env.DB, { schema })
  const userId = c.req.param('id')
  
  try {
    // Check if user exists
    const user = await db.select().from(schema.users)
      .where(eq(schema.users.id, userId))
      .get()
    
    if (!user) {
      return c.json({ error: 'Usuário não encontrado' }, 404)
    }
    
    // Delete user
    await db.delete(schema.users).where(eq(schema.users.id, userId))
    
    return c.json({ success: true })
    
  } catch (error) {
    console.error('Delete user error:', error)
    return c.json({ error: 'Erro interno do servidor' }, 500)
  }
})

export const adminRoutes = app
