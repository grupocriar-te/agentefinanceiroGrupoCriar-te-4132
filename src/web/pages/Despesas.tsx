import { useState, useMemo } from 'react';
import { useApp } from '../lib/context';
import { formatCurrency, maskCurrency, maskDate, parseCurrency, isValidDate, parseDate } from '../lib/store';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TableFooter } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Plus, Trash2, Pencil, CheckCircle2 } from 'lucide-react';

export const Despesas = () => {
  const { data, addDespesa, deleteDespesa, updateDespesa } = useApp();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  
  const [tipo, setTipo] = useState('');
  const [categoriaId, setCategoriaId] = useState('');
  const [dataInput, setDataInput] = useState('');
  const [valorInput, setValorInput] = useState('R$ 0,00');
  const [status, setStatus] = useState<'A pagar' | 'Pago'>('A pagar');
  const [tipoPessoa, setTipoPessoa] = useState<'PF' | 'PJ'>('PJ');
  const [dateError, setDateError] = useState('');
  
  // Filtros
  const [filterPessoa, setFilterPessoa] = useState<'all' | 'PF' | 'PJ'>('all');
  const [filterCategoria, setFilterCategoria] = useState('all');

  const filteredDespesas = useMemo(() => {
    return data.despesas
      .filter(d => {
        if (filterPessoa !== 'all' && d.tipoPessoa !== filterPessoa) return false;
        if (filterCategoria !== 'all' && d.categoriaId !== filterCategoria) return false;
        return true;
      })
      .sort((a, b) => {
        const dateA = parseDate(a.data);
        const dateB = parseDate(b.data);
        if (!dateA || !dateB) return 0;
        return dateB.getTime() - dateA.getTime();
      });
  }, [data.despesas, filterPessoa, filterCategoria]);

  const total = useMemo(() => {
    return filteredDespesas.reduce((sum, d) => sum + d.valor, 0);
  }, [filteredDespesas]);

  // Cards de resumo
  const resumo = useMemo(() => {
    const pf = data.despesas.filter(d => d.tipoPessoa === 'PF');
    const pj = data.despesas.filter(d => d.tipoPessoa === 'PJ');
    
    return {
      pfAPagar: pf.filter(d => d.status === 'A pagar').reduce((s, d) => s + d.valor, 0),
      pfPago: pf.filter(d => d.status === 'Pago').reduce((s, d) => s + d.valor, 0),
      pjAPagar: pj.filter(d => d.status === 'A pagar').reduce((s, d) => s + d.valor, 0),
      pjPago: pj.filter(d => d.status === 'Pago').reduce((s, d) => s + d.valor, 0),
    };
  }, [data.despesas]);

  const getCategoriaNome = (id: string) => {
    return data.categorias.find(c => c.id === id)?.nome || 'Sem categoria';
  };

  const resetForm = () => {
    setTipo('');
    setCategoriaId(data.categorias[0]?.id || '');
    setDataInput('');
    setValorInput('R$ 0,00');
    setStatus('A pagar');
    setTipoPessoa('PJ');
    setDateError('');
    setEditingId(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!isValidDate(dataInput)) {
      setDateError('Data não existente ou não suportada. Verifique a data correta.');
      return;
    }
    
    const valor = parseCurrency(valorInput);
    
    const despesaData = {
      tipo,
      categoriaId,
      data: dataInput,
      valor,
      status,
      tipoPessoa,
    };
    
    if (editingId) {
      updateDespesa(editingId, despesaData);
    } else {
      addDespesa(despesaData);
    }
    
    resetForm();
    setDialogOpen(false);
  };

  const handleEdit = (despesa: typeof data.despesas[0]) => {
    setEditingId(despesa.id);
    setTipo(despesa.tipo);
    setCategoriaId(despesa.categoriaId);
    setDataInput(despesa.data);
    setValorInput(maskCurrency((despesa.valor * 100).toString()));
    setStatus(despesa.status);
    setTipoPessoa(despesa.tipoPessoa);
    setDateError('');
    setDialogOpen(true);
  };

  const handleMarkAsPaid = (despesa: typeof data.despesas[0]) => {
    updateDespesa(despesa.id, { status: 'Pago' });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <h2 className="text-2xl lg:text-3xl font-bold text-slate-800">Despesas Gerais</h2>
        <Dialog open={dialogOpen} onOpenChange={(open) => { setDialogOpen(open); if (!open) resetForm(); }}>
          <DialogTrigger asChild>
            <Button className="gap-2 bg-emerald-600 hover:bg-emerald-700">
              <Plus size={18} />
              Nova Despesa
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{editingId ? 'Editar Despesa' : 'Nova Despesa'}</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <Label>Tipo de Despesa</Label>
                <Input 
                  value={tipo}
                  onChange={(e) => setTipo(e.target.value)}
                  placeholder="Ex: Aluguel, Fornecedor..."
                  required
                />
              </div>
              <div>
                <Label>Categoria</Label>
                <Select value={categoriaId} onValueChange={setCategoriaId}>
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione..." />
                  </SelectTrigger>
                  <SelectContent>
                    {data.categorias.map(c => (
                      <SelectItem key={c.id} value={c.id}>{c.nome}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Data</Label>
                <Input 
                  placeholder="dd/mm/aaaa"
                  value={dataInput}
                  onChange={(e) => {
                    setDataInput(maskDate(e.target.value));
                    setDateError('');
                  }}
                  maxLength={10}
                  required
                />
                {dateError && <p className="text-sm text-red-500 mt-1">{dateError}</p>}
              </div>
              <div>
                <Label>Valor (R$)</Label>
                <Input 
                  value={valorInput}
                  onChange={(e) => setValorInput(maskCurrency(e.target.value))}
                  required
                />
              </div>
              <div>
                <Label>Status</Label>
                <Select value={status} onValueChange={(v) => setStatus(v as 'A pagar' | 'Pago')}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="A pagar">A pagar</SelectItem>
                    <SelectItem value="Pago">Pago</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Tipo (PF ou PJ)</Label>
                <Select value={tipoPessoa} onValueChange={(v) => setTipoPessoa(v as 'PF' | 'PJ')}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="PF">Pessoa Física (PF)</SelectItem>
                    <SelectItem value="PJ">Pessoa Jurídica (PJ)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <Button type="submit" className="w-full bg-emerald-600 hover:bg-emerald-700">
                {editingId ? 'Salvar Alterações' : 'Adicionar Despesa'}
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Cards de Resumo */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="bg-blue-50 border-blue-200">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-blue-600">PF - A Pagar</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xl font-bold text-blue-700">{formatCurrency(resumo.pfAPagar)}</p>
          </CardContent>
        </Card>
        <Card className="bg-blue-50 border-blue-200">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-blue-600">PF - Pago</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xl font-bold text-blue-700">{formatCurrency(resumo.pfPago)}</p>
          </CardContent>
        </Card>
        <Card className="bg-purple-50 border-purple-200">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-purple-600">PJ - A Pagar</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xl font-bold text-purple-700">{formatCurrency(resumo.pjAPagar)}</p>
          </CardContent>
        </Card>
        <Card className="bg-purple-50 border-purple-200">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-purple-600">PJ - Pago</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-xl font-bold text-purple-700">{formatCurrency(resumo.pjPago)}</p>
          </CardContent>
        </Card>
      </div>

      {/* Filtros */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Filtros Rápidos</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-3">
            <Select value={filterPessoa} onValueChange={(v) => setFilterPessoa(v as 'all' | 'PF' | 'PJ')}>
              <SelectTrigger className="w-36">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todas</SelectItem>
                <SelectItem value="PF">Pessoa Física</SelectItem>
                <SelectItem value="PJ">Pessoa Jurídica</SelectItem>
              </SelectContent>
            </Select>
            <Select value={filterCategoria} onValueChange={setFilterCategoria}>
              <SelectTrigger className="w-40">
                <SelectValue placeholder="Categoria" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todas categorias</SelectItem>
                {data.categorias.map(c => (
                  <SelectItem key={c.id} value={c.id}>{c.nome}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Tabela */}
      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Tipo</TableHead>
                <TableHead>Categoria</TableHead>
                <TableHead>Data</TableHead>
                <TableHead className="text-right">Valor</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>PF/PJ</TableHead>
                <TableHead className="w-32">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredDespesas.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center text-slate-500 py-8">
                    Nenhuma despesa encontrada.
                  </TableCell>
                </TableRow>
              ) : (
                filteredDespesas.map(despesa => (
                  <TableRow key={despesa.id}>
                    <TableCell className="font-medium">{despesa.tipo}</TableCell>
                    <TableCell>{getCategoriaNome(despesa.categoriaId)}</TableCell>
                    <TableCell>{despesa.data}</TableCell>
                    <TableCell className="text-right font-medium text-rose-600">
                      {formatCurrency(despesa.valor)}
                    </TableCell>
                    <TableCell>
                      <Badge variant={despesa.status === 'Pago' ? 'default' : 'secondary'} 
                             className={despesa.status === 'Pago' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}>
                        {despesa.status}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className={despesa.tipoPessoa === 'PF' ? 'border-blue-500 text-blue-600' : 'border-purple-500 text-purple-600'}>
                        {despesa.tipoPessoa}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-1">
                        {despesa.status === 'A pagar' && (
                          <Button 
                            variant="ghost" 
                            size="sm"
                            onClick={() => handleMarkAsPaid(despesa)}
                            className="text-emerald-600 hover:text-emerald-700"
                            title="Marcar como pago"
                          >
                            <CheckCircle2 size={16} />
                          </Button>
                        )}
                        <Button 
                          variant="ghost" 
                          size="sm"
                          onClick={() => handleEdit(despesa)}
                        >
                          <Pencil size={16} />
                        </Button>
                        <Button 
                          variant="ghost" 
                          size="sm"
                          onClick={() => deleteDespesa(despesa.id)}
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
            <TableFooter>
              <TableRow className="bg-rose-50">
                <TableCell colSpan={3} className="font-bold text-slate-700">TOTAL</TableCell>
                <TableCell className="text-right font-bold text-rose-700 text-lg">
                  {formatCurrency(total)}
                </TableCell>
                <TableCell colSpan={3} />
              </TableRow>
            </TableFooter>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
};
