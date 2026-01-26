import { useState, useMemo } from 'react';
import { useApp } from '../lib/context';
import { formatCurrency, maskCurrency, maskDate, parseCurrency, isValidDate, parseDate, getDateMonthYear, exportToCSV } from '../lib/store';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TableFooter } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Plus, Trash2, Pencil, Download, ShoppingCart } from 'lucide-react';

const currentYear = new Date().getFullYear();
const years = Array.from({ length: 5 }, (_, i) => (currentYear - 2 + i).toString());

const months = [
  { value: 'all', label: 'Todos' },
  { value: '1', label: 'Janeiro' },
  { value: '2', label: 'Fevereiro' },
  { value: '3', label: 'Março' },
  { value: '4', label: 'Abril' },
  { value: '5', label: 'Maio' },
  { value: '6', label: 'Junho' },
  { value: '7', label: 'Julho' },
  { value: '8', label: 'Agosto' },
  { value: '9', label: 'Setembro' },
  { value: '10', label: 'Outubro' },
  { value: '11', label: 'Novembro' },
  { value: '12', label: 'Dezembro' },
];

export const Cardapio = () => {
  const { data, addProduto, deleteProduto, updateProduto } = useApp();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  
  const [nome, setNome] = useState('');
  const [dataEntrada, setDataEntrada] = useState('');
  const [quantidade, setQuantidade] = useState('');
  const [unidade, setUnidade] = useState<'kg' | 'un' | 'L'>('kg');
  const [custoUnitarioInput, setCustoUnitarioInput] = useState('R$ 0,00');
  const [dateError, setDateError] = useState('');

  // Filtros
  const [filterMonth, setFilterMonth] = useState('all');
  const [filterYear, setFilterYear] = useState(currentYear.toString());

  // Export
  const [exportDialogOpen, setExportDialogOpen] = useState(false);
  const [exportStartDate, setExportStartDate] = useState('');
  const [exportEndDate, setExportEndDate] = useState('');

  const filteredProdutos = useMemo(() => {
    return data.produtos
      .filter(p => {
        if (filterMonth !== 'all') {
          const d = getDateMonthYear(p.dataEntrada);
          if (!d) return false;
          if (d.month !== parseInt(filterMonth)) return false;
          if (d.year !== parseInt(filterYear)) return false;
        } else {
          const d = getDateMonthYear(p.dataEntrada);
          if (!d) return false;
          if (d.year !== parseInt(filterYear)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        const dateA = parseDate(a.dataEntrada);
        const dateB = parseDate(b.dataEntrada);
        if (!dateA || !dateB) return 0;
        return dateB.getTime() - dateA.getTime();
      });
  }, [data.produtos, filterMonth, filterYear]);

  const total = useMemo(() => {
    return filteredProdutos.reduce((sum, p) => sum + (p.quantidadeEntrada * p.custoUnitario), 0);
  }, [filteredProdutos]);

  const valorCompradoMes = useMemo(() => {
    const month = filterMonth !== 'all' ? parseInt(filterMonth) : new Date().getMonth() + 1;
    const year = parseInt(filterYear);
    
    return data.produtos
      .filter(p => {
        const d = getDateMonthYear(p.dataEntrada);
        return d && d.month === month && d.year === year;
      })
      .reduce((sum, p) => sum + (p.quantidadeEntrada * p.custoUnitario), 0);
  }, [data.produtos, filterMonth, filterYear]);

  const resetForm = () => {
    setNome('');
    setDataEntrada('');
    setQuantidade('');
    setUnidade('kg');
    setCustoUnitarioInput('R$ 0,00');
    setDateError('');
    setEditingId(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!isValidDate(dataEntrada)) {
      setDateError('Data não existente ou não suportada. Verifique a data correta.');
      return;
    }
    
    const custoUnitario = parseCurrency(custoUnitarioInput);
    const qtd = parseFloat(quantidade.replace(',', '.')) || 0;
    
    const produtoData = {
      nome,
      dataEntrada,
      quantidadeEntrada: qtd,
      unidade,
      custoUnitario,
    };
    
    if (editingId) {
      updateProduto(editingId, produtoData);
    } else {
      addProduto(produtoData);
    }
    
    resetForm();
    setDialogOpen(false);
  };

  const handleEdit = (produto: typeof data.produtos[0]) => {
    setEditingId(produto.id);
    setNome(produto.nome);
    setDataEntrada(produto.dataEntrada);
    setQuantidade(produto.quantidadeEntrada.toString().replace('.', ','));
    setUnidade(produto.unidade);
    setCustoUnitarioInput(maskCurrency((produto.custoUnitario * 100).toString()));
    setDateError('');
    setDialogOpen(true);
  };

  const handleExportCSV = () => {
    let toExport = filteredProdutos;
    
    if (exportStartDate && isValidDate(exportStartDate)) {
      const start = parseDate(exportStartDate);
      if (start) {
        toExport = toExport.filter(p => {
          const d = parseDate(p.dataEntrada);
          return d && d >= start;
        });
      }
    }
    
    if (exportEndDate && isValidDate(exportEndDate)) {
      const end = parseDate(exportEndDate);
      if (end) {
        toExport = toExport.filter(p => {
          const d = parseDate(p.dataEntrada);
          return d && d <= end;
        });
      }
    }
    
    exportToCSV(
      toExport.map(p => ({
        produto: p.nome,
        data_entrada: p.dataEntrada,
        quantidade: p.quantidadeEntrada,
        unidade: p.unidade,
        custo_unitario: p.custoUnitario,
        total: p.quantidadeEntrada * p.custoUnitario,
      })),
      'cardapio_compras',
      { 
        produto: 'Produto', 
        data_entrada: 'Data Entrada', 
        quantidade: 'Quantidade', 
        unidade: 'Unidade', 
        custo_unitario: 'Custo Unitário (R$)', 
        total: 'Total (R$)' 
      }
    );
    setExportDialogOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3">
          <ShoppingCart className="h-8 w-8 text-teal-500" />
          <h2 className="text-2xl lg:text-3xl font-bold text-slate-800">Cardápio (Compras/Insumos)</h2>
        </div>
        <div className="flex gap-2">
          <Dialog open={exportDialogOpen} onOpenChange={setExportDialogOpen}>
            <DialogTrigger asChild>
              <Button variant="outline" className="gap-2">
                <Download size={18} />
                Exportar CSV
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Exportar Compras</DialogTitle>
              </DialogHeader>
              <div className="space-y-4">
                <div>
                  <Label>Data Início (opcional)</Label>
                  <Input 
                    placeholder="dd/mm/aaaa" 
                    value={exportStartDate}
                    onChange={(e) => setExportStartDate(maskDate(e.target.value))}
                    maxLength={10}
                  />
                </div>
                <div>
                  <Label>Data Fim (opcional)</Label>
                  <Input 
                    placeholder="dd/mm/aaaa"
                    value={exportEndDate}
                    onChange={(e) => setExportEndDate(maskDate(e.target.value))}
                    maxLength={10}
                  />
                </div>
                <Button onClick={handleExportCSV} className="w-full">Exportar</Button>
              </div>
            </DialogContent>
          </Dialog>
          
          <Dialog open={dialogOpen} onOpenChange={(open) => { setDialogOpen(open); if (!open) resetForm(); }}>
            <DialogTrigger asChild>
              <Button className="gap-2 bg-emerald-600 hover:bg-emerald-700">
                <Plus size={18} />
                Novo Produto
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>{editingId ? 'Editar Produto' : 'Novo Produto'}</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <Label>Produto</Label>
                  <Input 
                    value={nome}
                    onChange={(e) => setNome(e.target.value)}
                    placeholder="Ex: Farinha de trigo"
                    required
                  />
                </div>
                <div>
                  <Label>Data Entrada</Label>
                  <Input 
                    placeholder="dd/mm/aaaa"
                    value={dataEntrada}
                    onChange={(e) => {
                      setDataEntrada(maskDate(e.target.value));
                      setDateError('');
                    }}
                    maxLength={10}
                    required
                  />
                  {dateError && <p className="text-sm text-red-500 mt-1">{dateError}</p>}
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>Quantidade</Label>
                    <Input 
                      value={quantidade}
                      onChange={(e) => setQuantidade(e.target.value.replace(/[^\d,]/g, ''))}
                      placeholder="Ex: 10,5"
                      required
                    />
                  </div>
                  <div>
                    <Label>Unidade</Label>
                    <Select value={unidade} onValueChange={(v) => setUnidade(v as 'kg' | 'un' | 'L')}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="kg">kg</SelectItem>
                        <SelectItem value="un">un</SelectItem>
                        <SelectItem value="L">L</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <div>
                  <Label>Custo Unitário (R$)</Label>
                  <Input 
                    value={custoUnitarioInput}
                    onChange={(e) => setCustoUnitarioInput(maskCurrency(e.target.value))}
                    required
                  />
                </div>
                <Button type="submit" className="w-full bg-emerald-600 hover:bg-emerald-700">
                  {editingId ? 'Salvar Alterações' : 'Adicionar Produto'}
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Card de Valor do Mês */}
      <Card className="bg-gradient-to-br from-teal-500 to-teal-600 text-white border-0">
        <CardHeader className="pb-2">
          <CardTitle className="text-sm text-teal-100">Valor Comprado no Período</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-3xl font-bold">{formatCurrency(valorCompradoMes)}</p>
        </CardContent>
      </Card>

      {/* Filtros */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base">Filtros</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-3">
            <Select value={filterMonth} onValueChange={setFilterMonth}>
              <SelectTrigger className="w-32">
                <SelectValue placeholder="Mês" />
              </SelectTrigger>
              <SelectContent>
                {months.map(m => (
                  <SelectItem key={m.value} value={m.value}>{m.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Select value={filterYear} onValueChange={setFilterYear}>
              <SelectTrigger className="w-24">
                <SelectValue placeholder="Ano" />
              </SelectTrigger>
              <SelectContent>
                {years.map(y => (
                  <SelectItem key={y} value={y}>{y}</SelectItem>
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
                <TableHead>Produto</TableHead>
                <TableHead>Data Entrada</TableHead>
                <TableHead className="text-right">Quantidade</TableHead>
                <TableHead>Unidade</TableHead>
                <TableHead className="text-right">Custo Unitário</TableHead>
                <TableHead className="text-right">Total</TableHead>
                <TableHead className="w-24">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredProdutos.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center text-slate-500 py-8">
                    Nenhum produto encontrado.
                  </TableCell>
                </TableRow>
              ) : (
                filteredProdutos.map(produto => {
                  const totalItem = produto.quantidadeEntrada * produto.custoUnitario;
                  return (
                    <TableRow key={produto.id}>
                      <TableCell className="font-medium">{produto.nome}</TableCell>
                      <TableCell>{produto.dataEntrada}</TableCell>
                      <TableCell className="text-right">{produto.quantidadeEntrada.toString().replace('.', ',')}</TableCell>
                      <TableCell>{produto.unidade}</TableCell>
                      <TableCell className="text-right">{formatCurrency(produto.custoUnitario)}</TableCell>
                      <TableCell className="text-right font-medium text-teal-600">
                        {formatCurrency(totalItem)}
                      </TableCell>
                      <TableCell>
                        <div className="flex gap-1">
                          <Button 
                            variant="ghost" 
                            size="sm"
                            onClick={() => handleEdit(produto)}
                          >
                            <Pencil size={16} />
                          </Button>
                          <Button 
                            variant="ghost" 
                            size="sm"
                            onClick={() => deleteProduto(produto.id)}
                            className="text-red-500 hover:text-red-700"
                          >
                            <Trash2 size={16} />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
            <TableFooter>
              <TableRow className="bg-teal-50">
                <TableCell colSpan={5} className="font-bold text-slate-700">TOTAL</TableCell>
                <TableCell className="text-right font-bold text-teal-700 text-lg">
                  {formatCurrency(total)}
                </TableCell>
                <TableCell />
              </TableRow>
            </TableFooter>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
};
