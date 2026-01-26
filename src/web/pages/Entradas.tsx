import { useState, useMemo } from 'react';
import { useApp } from '../lib/context';
import { formatCurrency, maskCurrency, maskDate, parseCurrency, isValidDate, exportToCSV, parseDate, getDateMonthYear } from '../lib/store';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TableFooter } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Plus, Download, Trash2, Pencil } from 'lucide-react';

const tiposEntrada = ['Venda', 'Serviço', 'Consultoria', 'Comissão', 'Outros'];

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

export const Entradas = () => {
  const { data, addEntrada, deleteEntrada, updateEntrada } = useApp();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  
  const [valorInput, setValorInput] = useState('R$ 0,00');
  const [dataInput, setDataInput] = useState('');
  const [tipoEntrada, setTipoEntrada] = useState('Venda');
  const [observacao, setObservacao] = useState('');
  const [dateError, setDateError] = useState('');
  
  // Filtros
  const [filterMonth, setFilterMonth] = useState('all');
  const [filterYear, setFilterYear] = useState(new Date().getFullYear().toString());
  const [filterTipo, setFilterTipo] = useState('all');

  // Export filters
  const [exportStartDate, setExportStartDate] = useState('');
  const [exportEndDate, setExportEndDate] = useState('');
  const [exportDialogOpen, setExportDialogOpen] = useState(false);

  const years = useMemo(() => {
    const currentYear = new Date().getFullYear();
    return Array.from({ length: 5 }, (_, i) => (currentYear - 2 + i).toString());
  }, []);

  const filteredEntradas = useMemo(() => {
    return data.entradas.filter(e => {
      // Filtro por tipo
      if (filterTipo !== 'all' && e.tipoEntrada !== filterTipo) return false;
      
      // Filtro por período
      if (filterMonth !== 'all') {
        const d = getDateMonthYear(e.data);
        if (!d) return false;
        if (d.month !== parseInt(filterMonth)) return false;
        if (d.year !== parseInt(filterYear)) return false;
      } else if (filterYear) {
        const d = getDateMonthYear(e.data);
        if (!d) return false;
        if (d.year !== parseInt(filterYear)) return false;
      }
      
      return true;
    }).sort((a, b) => {
      const dateA = parseDate(a.data);
      const dateB = parseDate(b.data);
      if (!dateA || !dateB) return 0;
      return dateB.getTime() - dateA.getTime();
    });
  }, [data.entradas, filterMonth, filterYear, filterTipo]);

  const total = useMemo(() => {
    return filteredEntradas.reduce((sum, e) => sum + e.valor, 0);
  }, [filteredEntradas]);

  const resetForm = () => {
    setValorInput('R$ 0,00');
    setDataInput('');
    setTipoEntrada('Venda');
    setObservacao('');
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
    
    if (editingId) {
      updateEntrada(editingId, {
        valor,
        data: dataInput,
        tipoEntrada,
        observacao,
      });
    } else {
      addEntrada({
        valor,
        data: dataInput,
        tipoEntrada,
        observacao,
      });
    }
    
    resetForm();
    setDialogOpen(false);
  };

  const handleEdit = (entrada: typeof data.entradas[0]) => {
    setEditingId(entrada.id);
    setValorInput(maskCurrency((entrada.valor * 100).toString()));
    setDataInput(entrada.data);
    setTipoEntrada(entrada.tipoEntrada);
    setObservacao(entrada.observacao || '');
    setDateError('');
    setDialogOpen(true);
  };

  const handleExportCSV = () => {
    let toExport = filteredEntradas;
    
    if (exportStartDate && isValidDate(exportStartDate)) {
      const start = parseDate(exportStartDate);
      if (start) {
        toExport = toExport.filter(e => {
          const d = parseDate(e.data);
          return d && d >= start;
        });
      }
    }
    
    if (exportEndDate && isValidDate(exportEndDate)) {
      const end = parseDate(exportEndDate);
      if (end) {
        toExport = toExport.filter(e => {
          const d = parseDate(e.data);
          return d && d <= end;
        });
      }
    }
    
    exportToCSV(
      toExport.map(e => ({
        data: e.data,
        tipo: e.tipoEntrada,
        valor: e.valor,
        observacao: e.observacao || '',
      })),
      'entradas_vendas',
      { data: 'Data', tipo: 'Tipo de Entrada', valor: 'Valor (R$)', observacao: 'Observação' }
    );
    setExportDialogOpen(false);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <h2 className="text-2xl lg:text-3xl font-bold text-slate-800">Entrada/Vendas</h2>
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
                <DialogTitle>Exportar Entradas</DialogTitle>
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
                Nova Entrada
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>{editingId ? 'Editar Entrada' : 'Nova Entrada'}</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <Label>Valor (R$)</Label>
                  <Input 
                    value={valorInput}
                    onChange={(e) => setValorInput(maskCurrency(e.target.value))}
                    required
                  />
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
                  <Label>Tipo de Entrada</Label>
                  <Select value={tipoEntrada} onValueChange={setTipoEntrada}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {tiposEntrada.map(t => (
                        <SelectItem key={t} value={t}>{t}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Observação (opcional)</Label>
                  <Input 
                    value={observacao}
                    onChange={(e) => setObservacao(e.target.value)}
                  />
                </div>
                <Button type="submit" className="w-full bg-emerald-600 hover:bg-emerald-700">
                  {editingId ? 'Salvar Alterações' : 'Adicionar Entrada'}
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </div>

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
            <Select value={filterTipo} onValueChange={setFilterTipo}>
              <SelectTrigger className="w-36">
                <SelectValue placeholder="Tipo" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos os tipos</SelectItem>
                {tiposEntrada.map(t => (
                  <SelectItem key={t} value={t}>{t}</SelectItem>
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
                <TableHead>Data</TableHead>
                <TableHead>Tipo</TableHead>
                <TableHead>Observação</TableHead>
                <TableHead className="text-right">Valor</TableHead>
                <TableHead className="w-24">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredEntradas.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center text-slate-500 py-8">
                    Nenhuma entrada encontrada.
                  </TableCell>
                </TableRow>
              ) : (
                filteredEntradas.map(entrada => (
                  <TableRow key={entrada.id}>
                    <TableCell>{entrada.data}</TableCell>
                    <TableCell>{entrada.tipoEntrada}</TableCell>
                    <TableCell className="text-slate-500">{entrada.observacao || '-'}</TableCell>
                    <TableCell className="text-right font-medium text-emerald-600">
                      {formatCurrency(entrada.valor)}
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-1">
                        <Button 
                          variant="ghost" 
                          size="sm"
                          onClick={() => handleEdit(entrada)}
                        >
                          <Pencil size={16} />
                        </Button>
                        <Button 
                          variant="ghost" 
                          size="sm"
                          onClick={() => deleteEntrada(entrada.id)}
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
              <TableRow className="bg-emerald-50">
                <TableCell colSpan={3} className="font-bold text-slate-700">TOTAL</TableCell>
                <TableCell className="text-right font-bold text-emerald-700 text-lg">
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
