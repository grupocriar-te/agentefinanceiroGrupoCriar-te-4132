import { useState } from 'react';
import { useApp } from '../lib/context';
import { formatCurrency, maskCurrency, parseCurrency } from '../lib/store';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Settings, Building2, Wallet, Tags, Plus, Trash2, Pencil, Save } from 'lucide-react';

export const Configuracoes = () => {
  const { 
    data, 
    setNomeEmpresa, 
    addConta, updateConta, deleteConta,
    addCategoria, updateCategoria, deleteCategoria 
  } = useApp();
  
  const [nomeEmpresaInput, setNomeEmpresaInput] = useState(data.configuracoes.nomeEmpresa);
  const [empresaSaved, setEmpresaSaved] = useState(false);
  
  // Conta form
  const [contaDialogOpen, setContaDialogOpen] = useState(false);
  const [editingContaId, setEditingContaId] = useState<string | null>(null);
  const [contaNome, setContaNome] = useState('');
  const [contaSaldoInput, setContaSaldoInput] = useState('R$ 0,00');
  
  // Categoria form
  const [categoriaDialogOpen, setCategoriaDialogOpen] = useState(false);
  const [editingCategoriaId, setEditingCategoriaId] = useState<string | null>(null);
  const [categoriaNome, setCategoriaNome] = useState('');
  const [categoriaCentroCusto, setCategoriaCentroCusto] = useState('');

  const handleSaveEmpresa = () => {
    setNomeEmpresa(nomeEmpresaInput);
    setEmpresaSaved(true);
    setTimeout(() => setEmpresaSaved(false), 2000);
  };

  // Conta handlers
  const resetContaForm = () => {
    setContaNome('');
    setContaSaldoInput('R$ 0,00');
    setEditingContaId(null);
  };

  const handleSubmitConta = (e: React.FormEvent) => {
    e.preventDefault();
    const saldo = parseCurrency(contaSaldoInput);
    
    if (editingContaId) {
      updateConta(editingContaId, { nome: contaNome, saldoInicial: saldo });
    } else {
      addConta({ nome: contaNome, saldoInicial: saldo });
    }
    
    resetContaForm();
    setContaDialogOpen(false);
  };

  const handleEditConta = (conta: typeof data.contas[0]) => {
    setEditingContaId(conta.id);
    setContaNome(conta.nome);
    setContaSaldoInput(maskCurrency((conta.saldoInicial * 100).toString()));
    setContaDialogOpen(true);
  };

  // Categoria handlers
  const resetCategoriaForm = () => {
    setCategoriaNome('');
    setCategoriaCentroCusto('');
    setEditingCategoriaId(null);
  };

  const handleSubmitCategoria = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (editingCategoriaId) {
      updateCategoria(editingCategoriaId, { 
        nome: categoriaNome, 
        centroCusto: categoriaCentroCusto || undefined 
      });
    } else {
      addCategoria({ 
        nome: categoriaNome, 
        centroCusto: categoriaCentroCusto || undefined 
      });
    }
    
    resetCategoriaForm();
    setCategoriaDialogOpen(false);
  };

  const handleEditCategoria = (categoria: typeof data.categorias[0]) => {
    setEditingCategoriaId(categoria.id);
    setCategoriaNome(categoria.nome);
    setCategoriaCentroCusto(categoria.centroCusto || '');
    setCategoriaDialogOpen(true);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <Settings className="h-8 w-8 text-slate-500" />
        <h2 className="text-2xl lg:text-3xl font-bold text-slate-800">Configurações</h2>
      </div>

      {/* Nome da Empresa */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <Building2 className="h-5 w-5 text-emerald-500" />
            <CardTitle className="text-lg">Nome da Empresa</CardTitle>
          </div>
          <CardDescription>
            Este nome será exibido no cabeçalho do sistema.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex gap-3">
            <Input 
              value={nomeEmpresaInput}
              onChange={(e) => setNomeEmpresaInput(e.target.value)}
              placeholder="Nome da sua empresa"
              className="max-w-md"
            />
            <Button onClick={handleSaveEmpresa} className="gap-2 bg-emerald-600 hover:bg-emerald-700">
              <Save size={16} />
              Salvar
            </Button>
          </div>
          {empresaSaved && (
            <p className="text-sm text-emerald-600 mt-2">Nome salvo com sucesso!</p>
          )}
        </CardContent>
      </Card>

      {/* Contas/Carteiras */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Wallet className="h-5 w-5 text-blue-500" />
              <CardTitle className="text-lg">Contas / Carteiras</CardTitle>
            </div>
            <Dialog open={contaDialogOpen} onOpenChange={(open) => { setContaDialogOpen(open); if (!open) resetContaForm(); }}>
              <DialogTrigger asChild>
                <Button size="sm" className="gap-1 bg-blue-600 hover:bg-blue-700">
                  <Plus size={16} />
                  Nova Conta
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>{editingContaId ? 'Editar Conta' : 'Nova Conta'}</DialogTitle>
                </DialogHeader>
                <form onSubmit={handleSubmitConta} className="space-y-4">
                  <div>
                    <Label>Nome da Conta</Label>
                    <Input 
                      value={contaNome}
                      onChange={(e) => setContaNome(e.target.value)}
                      placeholder="Ex: Conta Corrente, Caixa..."
                      required
                    />
                  </div>
                  <div>
                    <Label>Saldo Inicial (R$)</Label>
                    <Input 
                      value={contaSaldoInput}
                      onChange={(e) => setContaSaldoInput(maskCurrency(e.target.value))}
                      required
                    />
                  </div>
                  <Button type="submit" className="w-full bg-blue-600 hover:bg-blue-700">
                    {editingContaId ? 'Salvar Alterações' : 'Adicionar Conta'}
                  </Button>
                </form>
              </DialogContent>
            </Dialog>
          </div>
          <CardDescription>
            Gerencie suas contas bancárias e carteiras.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nome</TableHead>
                <TableHead className="text-right">Saldo Inicial</TableHead>
                <TableHead className="w-24">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.contas.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={3} className="text-center text-slate-500 py-6">
                    Nenhuma conta cadastrada.
                  </TableCell>
                </TableRow>
              ) : (
                data.contas.map(conta => (
                  <TableRow key={conta.id}>
                    <TableCell className="font-medium">{conta.nome}</TableCell>
                    <TableCell className="text-right">{formatCurrency(conta.saldoInicial)}</TableCell>
                    <TableCell>
                      <div className="flex gap-1">
                        <Button 
                          variant="ghost" 
                          size="sm"
                          onClick={() => handleEditConta(conta)}
                        >
                          <Pencil size={16} />
                        </Button>
                        <Button 
                          variant="ghost" 
                          size="sm"
                          onClick={() => deleteConta(conta.id)}
                          className="text-red-500 hover:text-red-700"
                        >
                          <Trash2 size={16} />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Categorias */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Tags className="h-5 w-5 text-purple-500" />
              <CardTitle className="text-lg">Categorias</CardTitle>
            </div>
            <Dialog open={categoriaDialogOpen} onOpenChange={(open) => { setCategoriaDialogOpen(open); if (!open) resetCategoriaForm(); }}>
              <DialogTrigger asChild>
                <Button size="sm" className="gap-1 bg-purple-600 hover:bg-purple-700">
                  <Plus size={16} />
                  Nova Categoria
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>{editingCategoriaId ? 'Editar Categoria' : 'Nova Categoria'}</DialogTitle>
                </DialogHeader>
                <form onSubmit={handleSubmitCategoria} className="space-y-4">
                  <div>
                    <Label>Nome da Categoria</Label>
                    <Input 
                      value={categoriaNome}
                      onChange={(e) => setCategoriaNome(e.target.value)}
                      placeholder="Ex: Aluguel, Marketing..."
                      required
                    />
                  </div>
                  <div>
                    <Label>Centro de Custo (opcional)</Label>
                    <Input 
                      value={categoriaCentroCusto}
                      onChange={(e) => setCategoriaCentroCusto(e.target.value)}
                      placeholder="Ex: Operacional, Administrativo..."
                    />
                  </div>
                  <Button type="submit" className="w-full bg-purple-600 hover:bg-purple-700">
                    {editingCategoriaId ? 'Salvar Alterações' : 'Adicionar Categoria'}
                  </Button>
                </form>
              </DialogContent>
            </Dialog>
          </div>
          <CardDescription>
            Categorias são usadas para classificar despesas.
          </CardDescription>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Nome</TableHead>
                <TableHead>Centro de Custo</TableHead>
                <TableHead className="w-24">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.categorias.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={3} className="text-center text-slate-500 py-6">
                    Nenhuma categoria cadastrada.
                  </TableCell>
                </TableRow>
              ) : (
                data.categorias.map(categoria => (
                  <TableRow key={categoria.id}>
                    <TableCell className="font-medium">{categoria.nome}</TableCell>
                    <TableCell className="text-slate-500">{categoria.centroCusto || '-'}</TableCell>
                    <TableCell>
                      <div className="flex gap-1">
                        <Button 
                          variant="ghost" 
                          size="sm"
                          onClick={() => handleEditCategoria(categoria)}
                        >
                          <Pencil size={16} />
                        </Button>
                        <Button 
                          variant="ghost" 
                          size="sm"
                          onClick={() => deleteCategoria(categoria.id)}
                          className="text-red-500 hover:text-red-700"
                        >
                          <Trash2 size={16} />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
};
