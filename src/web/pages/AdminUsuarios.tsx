import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog'
import { Badge } from '@/components/ui/badge'

interface User {
  id: string
  name: string
  email: string
  active: boolean
  created_at: string
}

const validateEmail = (email: string): boolean => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  return emailRegex.test(email)
}

export const AdminUsuarios = () => {
  const [users, setUsers] = useState<User[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [dialogOpen, setDialogOpen] = useState(false)
  const [editingUser, setEditingUser] = useState<User | null>(null)
  
  // Form state
  const [formName, setFormName] = useState('')
  const [formEmail, setFormEmail] = useState('')
  const [formPassword, setFormPassword] = useState('')
  const [formActive, setFormActive] = useState(true)
  const [formError, setFormError] = useState('')
  const [emailError, setEmailError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  
  // Load users
  const loadUsers = async () => {
    try {
      const response = await fetch('/api/admin/users')
      const data = await response.json()
      if (data.users) {
        setUsers(data.users)
      }
    } catch (err) {
      setError('Erro ao carregar usuários')
    } finally {
      setLoading(false)
    }
  }
  
  useEffect(() => {
    loadUsers()
  }, [])
  
  const resetForm = () => {
    setFormName('')
    setFormEmail('')
    setFormPassword('')
    setFormActive(true)
    setFormError('')
    setEmailError('')
    setEditingUser(null)
  }
  
  const openCreateDialog = () => {
    resetForm()
    setDialogOpen(true)
  }
  
  const openEditDialog = (user: User) => {
    setEditingUser(user)
    setFormName(user.name)
    setFormEmail(user.email)
    setFormPassword('')
    setFormActive(user.active)
    setFormError('')
    setEmailError('')
    setDialogOpen(true)
  }
  
  const handleEmailChange = (value: string) => {
    setFormEmail(value)
    if (value && !validateEmail(value)) {
      setEmailError('Formato de email inválido')
    } else {
      setEmailError('')
    }
  }
  
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setFormError('')
    
    // Validate
    if (!formName.trim()) {
      setFormError('Nome é obrigatório')
      return
    }
    
    if (!formEmail.trim()) {
      setFormError('Email é obrigatório')
      return
    }
    
    if (!validateEmail(formEmail)) {
      setFormError('Formato de email inválido')
      return
    }
    
    // Check email uniqueness (excluding current user if editing)
    const emailExists = users.some(u => 
      u.email.toLowerCase() === formEmail.toLowerCase().trim() && 
      (!editingUser || u.id !== editingUser.id)
    )
    
    if (emailExists) {
      setFormError('Este email já está cadastrado')
      return
    }
    
    if (!editingUser && (!formPassword || formPassword.length < 6)) {
      setFormError('A senha deve ter pelo menos 6 caracteres')
      return
    }
    
    if (editingUser && formPassword && formPassword.length < 6) {
      setFormError('A senha deve ter pelo menos 6 caracteres')
      return
    }
    
    setSubmitting(true)
    
    try {
      const url = editingUser ? `/api/admin/users/${editingUser.id}` : '/api/admin/users'
      const method = editingUser ? 'PUT' : 'POST'
      
      const body: Record<string, unknown> = {
        name: formName.trim(),
        email: formEmail.toLowerCase().trim(),
        active: formActive
      }
      
      if (formPassword) {
        body.password = formPassword
      }
      
      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body)
      })
      
      const data = await response.json()
      
      if (data.success) {
        setDialogOpen(false)
        resetForm()
        loadUsers()
      } else {
        if (data.error?.includes('unique') || data.error?.includes('email')) {
          setFormError('Este email já está cadastrado')
        } else {
          setFormError(data.error || 'Erro ao salvar usuário')
        }
      }
    } catch (err) {
      setFormError('Erro de conexão. Tente novamente.')
    } finally {
      setSubmitting(false)
    }
  }
  
  const handleDelete = async (user: User) => {
    if (!confirm(`Tem certeza que deseja excluir o usuário "${user.name}"?`)) {
      return
    }
    
    try {
      const response = await fetch(`/api/admin/users/${user.id}`, {
        method: 'DELETE'
      })
      
      const data = await response.json()
      
      if (data.success) {
        loadUsers()
      } else {
        alert(data.error || 'Erro ao excluir usuário')
      }
    } catch (err) {
      alert('Erro de conexão')
    }
  }
  
  if (loading) {
    return (
      <div className="p-6">
        <Card className="bg-slate-800/50 border-slate-700">
          <CardContent className="p-8 text-center">
            <p className="text-slate-400">Carregando usuários...</p>
          </CardContent>
        </Card>
      </div>
    )
  }
  
  return (
    <div className="p-6 space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-bold text-slate-100">Gerenciar Usuários</h1>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button onClick={openCreateDialog} className="bg-emerald-600 hover:bg-emerald-700">
              + Novo Usuário
            </Button>
          </DialogTrigger>
          <DialogContent className="bg-slate-800 border-slate-700">
            <DialogHeader>
              <DialogTitle className="text-slate-100">
                {editingUser ? 'Editar Usuário' : 'Novo Usuário'}
              </DialogTitle>
            </DialogHeader>
            
            <form onSubmit={handleSubmit} className="space-y-4 mt-4">
              {formError && (
                <div className="bg-red-900/30 border border-red-700 text-red-400 px-4 py-2 rounded text-sm">
                  {formError}
                </div>
              )}
              
              <div className="space-y-2">
                <Label htmlFor="name" className="text-slate-300">
                  Nome <span className="text-red-400">*</span>
                </Label>
                <Input
                  id="name"
                  type="text"
                  value={formName}
                  onChange={(e) => setFormName(e.target.value)}
                  placeholder="Nome do usuário"
                  className="bg-slate-900/50 border-slate-600 text-slate-100"
                  disabled={submitting}
                  required
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="email" className="text-slate-300">
                  Email <span className="text-red-400">*</span>
                </Label>
                <Input
                  id="email"
                  type="email"
                  value={formEmail}
                  onChange={(e) => handleEmailChange(e.target.value)}
                  placeholder="usuario@email.com"
                  className={`bg-slate-900/50 border-slate-600 text-slate-100 ${emailError ? 'border-red-500' : ''}`}
                  disabled={submitting}
                  required
                />
                {emailError && (
                  <p className="text-red-400 text-xs">{emailError}</p>
                )}
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="password" className="text-slate-300">
                  Senha {!editingUser && <span className="text-red-400">*</span>}
                  {editingUser && <span className="text-slate-500 text-xs ml-2">(deixe em branco para manter)</span>}
                </Label>
                <Input
                  id="password"
                  type="password"
                  value={formPassword}
                  onChange={(e) => setFormPassword(e.target.value)}
                  placeholder={editingUser ? "Nova senha (opcional)" : "Mínimo 6 caracteres"}
                  className="bg-slate-900/50 border-slate-600 text-slate-100"
                  disabled={submitting}
                  required={!editingUser}
                />
              </div>
              
              <div className="flex items-center space-x-2">
                <input
                  id="active"
                  type="checkbox"
                  checked={formActive}
                  onChange={(e) => setFormActive(e.target.checked)}
                  className="w-4 h-4 rounded border-slate-600 bg-slate-900"
                  disabled={submitting}
                />
                <Label htmlFor="active" className="text-slate-300">
                  Usuário ativo
                </Label>
              </div>
              
              <div className="flex justify-end gap-3 pt-4">
                <Button
                  type="button"
                  variant="ghost"
                  onClick={() => setDialogOpen(false)}
                  disabled={submitting}
                  className="text-slate-400"
                >
                  Cancelar
                </Button>
                <Button
                  type="submit"
                  className="bg-emerald-600 hover:bg-emerald-700"
                  disabled={submitting || !!emailError}
                >
                  {submitting ? 'Salvando...' : (editingUser ? 'Salvar' : 'Criar')}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>
      
      {error && (
        <div className="bg-red-900/30 border border-red-700 text-red-400 px-4 py-3 rounded">
          {error}
        </div>
      )}
      
      <Card className="bg-slate-800/50 border-slate-700">
        <CardHeader>
          <CardTitle className="text-slate-100 text-lg">Usuários Cadastrados</CardTitle>
        </CardHeader>
        <CardContent>
          {users.length === 0 ? (
            <p className="text-slate-400 text-center py-8">Nenhum usuário cadastrado</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow className="border-slate-700 hover:bg-transparent">
                  <TableHead className="text-slate-400">Nome</TableHead>
                  <TableHead className="text-slate-400">Email</TableHead>
                  <TableHead className="text-slate-400">Status</TableHead>
                  <TableHead className="text-slate-400 text-right">Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {users.map((user) => (
                  <TableRow key={user.id} className="border-slate-700">
                    <TableCell className="text-slate-200">{user.name}</TableCell>
                    <TableCell className="text-slate-300">{user.email}</TableCell>
                    <TableCell>
                      <Badge className={user.active ? 'bg-emerald-600' : 'bg-slate-600'}>
                        {user.active ? 'Ativo' : 'Inativo'}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => openEditDialog(user)}
                        className="text-blue-400 hover:text-blue-300 mr-2"
                      >
                        Editar
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDelete(user)}
                        className="text-red-400 hover:text-red-300"
                      >
                        Excluir
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
