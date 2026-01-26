import { useState, useEffect, useCallback } from 'react'
import { useLocation, Link } from 'wouter'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'

interface CaptchaState {
  a: number
  b: number
  answer: number
}

const generateCaptcha = (): CaptchaState => {
  const a = Math.floor(Math.random() * 10) + 1
  const b = Math.floor(Math.random() * 10) + 1
  return { a, b, answer: a + b }
}

export const ForgotPassword = () => {
  const [, setLocation] = useLocation()
  const [email, setEmail] = useState('')
  const [captchaInput, setCaptchaInput] = useState('')
  const [captcha, setCaptcha] = useState<CaptchaState>(generateCaptcha)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)
  const [recoveryCode, setRecoveryCode] = useState('')
  const [copied, setCopied] = useState(false)
  
  // Anti-abuse: track failures and lockout
  const [failCount, setFailCount] = useState(0)
  const [lockoutUntil, setLockoutUntil] = useState<number | null>(null)
  const [lockoutRemaining, setLockoutRemaining] = useState(0)
  
  // Update lockout countdown
  useEffect(() => {
    if (!lockoutUntil) return
    
    const interval = setInterval(() => {
      const remaining = Math.max(0, Math.ceil((lockoutUntil - Date.now()) / 1000))
      setLockoutRemaining(remaining)
      
      if (remaining === 0) {
        setLockoutUntil(null)
        setFailCount(0)
      }
    }, 1000)
    
    return () => clearInterval(interval)
  }, [lockoutUntil])
  
  const refreshCaptcha = useCallback(() => {
    setCaptcha(generateCaptcha())
    setCaptchaInput('')
  }, [])
  
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    
    // Check lockout
    if (lockoutUntil && Date.now() < lockoutUntil) {
      setError(`Aguarde ${lockoutRemaining} segundos antes de tentar novamente.`)
      return
    }
    
    // Validate captcha
    if (parseInt(captchaInput, 10) !== captcha.answer) {
      const newFailCount = failCount + 1
      setFailCount(newFailCount)
      
      if (newFailCount >= 3) {
        setLockoutUntil(Date.now() + 30000)
        setLockoutRemaining(30)
        setError('Muitas tentativas incorretas. Aguarde 30 segundos.')
      } else {
        setError('Resposta do captcha incorreta.')
      }
      
      refreshCaptcha()
      return
    }
    
    // Validate email
    if (!email || !email.includes('@')) {
      setError('Digite um email válido.')
      return
    }
    
    setLoading(true)
    
    try {
      const response = await fetch('/api/forgot-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: email.toLowerCase().trim() })
      })
      
      const data = await response.json()
      
      if (data.success) {
        setSuccess(true)
        if (data.recoveryCode) {
          setRecoveryCode(data.recoveryCode)
        }
      } else {
        setError(data.error || 'Erro ao processar solicitação.')
        refreshCaptcha()
      }
    } catch (err) {
      setError('Erro de conexão. Tente novamente.')
      refreshCaptcha()
    } finally {
      setLoading(false)
    }
  }
  
  const copyCode = async () => {
    try {
      await navigator.clipboard.writeText(recoveryCode)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      // Fallback for older browsers
      const textArea = document.createElement('textarea')
      textArea.value = recoveryCode
      document.body.appendChild(textArea)
      textArea.select()
      document.execCommand('copy')
      document.body.removeChild(textArea)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    }
  }
  
  const isLocked = lockoutUntil && Date.now() < lockoutUntil
  
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 flex items-center justify-center p-4">
      <Card className="w-full max-w-md bg-slate-800/50 border-slate-700 backdrop-blur-sm">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl font-bold text-slate-100">
            Recuperar Senha
          </CardTitle>
          <CardDescription className="text-slate-400">
            {success 
              ? 'Código de recuperação gerado' 
              : 'Digite seu email para recuperar sua senha'
            }
          </CardDescription>
        </CardHeader>
        
        <CardContent>
          {success ? (
            <div className="space-y-6">
              <div className="text-center">
                <p className="text-slate-300 mb-4">
                  Se o e-mail estiver cadastrado, prossiga para redefinir a senha.
                </p>
                
                {recoveryCode && (
                  <div className="bg-emerald-900/30 border border-emerald-700 rounded-lg p-4 mb-4">
                    <p className="text-emerald-400 text-sm font-medium mb-2">
                      CÓDIGO DE RECUPERAÇÃO:
                    </p>
                    <div className="bg-slate-900/50 rounded p-3 break-all font-mono text-sm text-emerald-300 mb-3">
                      {recoveryCode}
                    </div>
                    <Button
                      onClick={copyCode}
                      variant="outline"
                      size="sm"
                      className="border-emerald-600 text-emerald-400 hover:bg-emerald-900/30"
                    >
                      {copied ? '✓ Copiado!' : 'Copiar código'}
                    </Button>
                    <p className="text-slate-500 text-xs mt-3">
                      Este código expira em 30 minutos. Guarde-o em local seguro.
                    </p>
                  </div>
                )}
              </div>
              
              <div className="flex flex-col gap-3">
                <Button
                  onClick={() => setLocation('/reset-password')}
                  className="w-full bg-blue-600 hover:bg-blue-700"
                >
                  Redefinir Senha
                </Button>
                <Link href="/login">
                  <Button
                    variant="ghost"
                    className="w-full text-slate-400 hover:text-slate-200"
                  >
                    Voltar ao Login
                  </Button>
                </Link>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5">
              {error && (
                <div className="bg-red-900/30 border border-red-700 text-red-400 px-4 py-3 rounded-lg text-sm">
                  {error}
                </div>
              )}
              
              <div className="space-y-2">
                <Label htmlFor="email" className="text-slate-300">
                  Email
                </Label>
                <Input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="seu@email.com"
                  className="bg-slate-900/50 border-slate-600 text-slate-100 placeholder:text-slate-500"
                  disabled={loading || !!isLocked}
                  required
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="captcha" className="text-slate-300">
                  Verificação: Quanto é {captcha.a} + {captcha.b}?
                </Label>
                <div className="flex gap-2">
                  <Input
                    id="captcha"
                    type="number"
                    value={captchaInput}
                    onChange={(e) => setCaptchaInput(e.target.value)}
                    placeholder="Resposta"
                    className="bg-slate-900/50 border-slate-600 text-slate-100 placeholder:text-slate-500"
                    disabled={loading || !!isLocked}
                    required
                  />
                  <Button
                    type="button"
                    variant="outline"
                    onClick={refreshCaptcha}
                    className="border-slate-600 text-slate-400 hover:text-slate-200"
                    disabled={loading || !!isLocked}
                  >
                    ↻
                  </Button>
                </div>
              </div>
              
              {isLocked && (
                <div className="bg-amber-900/30 border border-amber-700 text-amber-400 px-4 py-3 rounded-lg text-sm text-center">
                  Bloqueado por {lockoutRemaining} segundos
                </div>
              )}
              
              <Button
                type="submit"
                className="w-full bg-blue-600 hover:bg-blue-700"
                disabled={loading || !!isLocked}
              >
                {loading ? 'Enviando...' : 'Solicitar Recuperação'}
              </Button>
              
              <div className="text-center">
                <Link href="/login">
                  <span className="text-sm text-slate-400 hover:text-slate-200 cursor-pointer">
                    Voltar ao Login
                  </span>
                </Link>
              </div>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
