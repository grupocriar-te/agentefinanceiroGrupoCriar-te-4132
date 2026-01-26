import { useState, useCallback, useEffect } from 'react'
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

export const ResetPassword = () => {
  const [, setLocation] = useLocation()
  const [email, setEmail] = useState('')
  const [recoveryCode, setRecoveryCode] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [captchaInput, setCaptchaInput] = useState('')
  const [captcha, setCaptcha] = useState<CaptchaState>(generateCaptcha)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)
  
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
    
    // Validate fields
    if (!email || !email.includes('@')) {
      setError('Digite um email válido.')
      return
    }
    
    if (!recoveryCode || recoveryCode.trim().length < 10) {
      setError('Digite o código de recuperação válido.')
      return
    }
    
    if (!newPassword || newPassword.length < 6) {
      setError('A senha deve ter pelo menos 6 caracteres.')
      return
    }
    
    if (newPassword !== confirmPassword) {
      setError('As senhas não conferem.')
      return
    }
    
    setLoading(true)
    
    try {
      const response = await fetch('/api/reset-password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ 
          email: email.toLowerCase().trim(),
          recoveryCode: recoveryCode.trim(),
          newPassword 
        })
      })
      
      const data = await response.json()
      
      if (data.success) {
        setSuccess(true)
        // Redirect to login after 3 seconds
        setTimeout(() => {
          setLocation('/login')
        }, 3000)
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
  
  const isLocked = lockoutUntil && Date.now() < lockoutUntil
  
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-slate-800 to-slate-900 flex items-center justify-center p-4">
      <Card className="w-full max-w-md bg-slate-800/50 border-slate-700 backdrop-blur-sm">
        <CardHeader className="text-center">
          <CardTitle className="text-2xl font-bold text-slate-100">
            Redefinir Senha
          </CardTitle>
          <CardDescription className="text-slate-400">
            {success 
              ? 'Senha atualizada com sucesso!' 
              : 'Digite seu email, o código de recuperação e a nova senha'
            }
          </CardDescription>
        </CardHeader>
        
        <CardContent>
          {success ? (
            <div className="space-y-6">
              <div className="text-center">
                <div className="bg-emerald-900/30 border border-emerald-700 rounded-lg p-6 mb-4">
                  <div className="text-emerald-400 text-4xl mb-3">✓</div>
                  <p className="text-emerald-300 font-medium">
                    Senha atualizada com sucesso!
                  </p>
                  <p className="text-slate-400 text-sm mt-2">
                    Redirecionando para o login...
                  </p>
                </div>
              </div>
              
              <Link href="/login">
                <Button className="w-full bg-blue-600 hover:bg-blue-700">
                  Ir para Login
                </Button>
              </Link>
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
                <Label htmlFor="recoveryCode" className="text-slate-300">
                  Código de Recuperação
                </Label>
                <Input
                  id="recoveryCode"
                  type="text"
                  value={recoveryCode}
                  onChange={(e) => setRecoveryCode(e.target.value)}
                  placeholder="Cole o código recebido"
                  className="bg-slate-900/50 border-slate-600 text-slate-100 placeholder:text-slate-500 font-mono text-sm"
                  disabled={loading || !!isLocked}
                  required
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="newPassword" className="text-slate-300">
                  Nova Senha
                </Label>
                <Input
                  id="newPassword"
                  type="password"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Mínimo 6 caracteres"
                  className="bg-slate-900/50 border-slate-600 text-slate-100 placeholder:text-slate-500"
                  disabled={loading || !!isLocked}
                  required
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="confirmPassword" className="text-slate-300">
                  Confirmar Nova Senha
                </Label>
                <Input
                  id="confirmPassword"
                  type="password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Repita a senha"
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
                {loading ? 'Atualizando...' : 'Redefinir Senha'}
              </Button>
              
              <div className="flex justify-between text-sm">
                <Link href="/forgot-password">
                  <span className="text-slate-400 hover:text-slate-200 cursor-pointer">
                    Solicitar novo código
                  </span>
                </Link>
                <Link href="/login">
                  <span className="text-slate-400 hover:text-slate-200 cursor-pointer">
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
