/**
 * Cryptographic utilities for password hashing and token generation
 * Uses WebCrypto API for Cloudflare Workers compatibility
 */

// Generate random bytes and return as hex string
export const generateRandomToken = async (bytes: number = 32): Promise<string> => {
  const buffer = new Uint8Array(bytes)
  crypto.getRandomValues(buffer)
  return Array.from(buffer).map(b => b.toString(16).padStart(2, '0')).join('')
}

// Hash string using SHA-256
export const hashSHA256 = async (input: string): Promise<string> => {
  const encoder = new TextEncoder()
  const data = encoder.encode(input)
  const hashBuffer = await crypto.subtle.digest('SHA-256', data)
  const hashArray = Array.from(new Uint8Array(hashBuffer))
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('')
}

// Generate random salt
export const generateSalt = async (): Promise<string> => {
  return generateRandomToken(16)
}

// Hash password using PBKDF2 with 100k iterations
export const hashPassword = async (password: string, salt?: string): Promise<{ hash: string; salt: string }> => {
  const passwordSalt = salt || await generateSalt()
  const encoder = new TextEncoder()
  
  // Import password as key
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    encoder.encode(password),
    'PBKDF2',
    false,
    ['deriveBits']
  )
  
  // Derive bits using PBKDF2 with 100k iterations
  const derivedBits = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: encoder.encode(passwordSalt),
      iterations: 100000,
      hash: 'SHA-256'
    },
    keyMaterial,
    256
  )
  
  const hashArray = Array.from(new Uint8Array(derivedBits))
  const hash = hashArray.map(b => b.toString(16).padStart(2, '0')).join('')
  
  return { hash, salt: passwordSalt }
}

// Verify password against stored hash
export const verifyPassword = async (password: string, storedHash: string, salt: string): Promise<boolean> => {
  const { hash } = await hashPassword(password, salt)
  return hash === storedHash
}

// Format password hash for storage (includes salt)
export const formatPasswordForStorage = (hash: string, salt: string): string => {
  return `${salt}:${hash}`
}

// Parse stored password hash
export const parseStoredPassword = (stored: string): { hash: string; salt: string } | null => {
  const parts = stored.split(':')
  if (parts.length !== 2) return null
  return { salt: parts[0], hash: parts[1] }
}
