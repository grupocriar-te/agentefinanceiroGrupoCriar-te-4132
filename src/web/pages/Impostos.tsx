import { useState, useMemo } from 'react';
import { useApp } from '../lib/context';
import { formatCurrency, maskCurrency, maskDate, parseCurrency, isValidDate, getAlertStatus, parseDate } from '../lib/store';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TableFooter } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Plus, Trash2, Pencil, CheckCircle2 } from 'lucide-react';

const tiposImposto = [
  'IRPJ', 'CSLL', 'PIS', 'COFINS', 'ISS', 'ICMS', 
  'Simples Nacional', 'INSS', 'FGTS', 'DAS', 
  'Contribuição Sindical', 'Outros'
];

export const Impostos = () => {
  const { data, addImposto, deleteImposto, updateImposto } = useApp();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  
  const [tipoImposto, setTipoImposto] = useState('Simples Nacional');
  const [valorInput, setValorInput] = useState('R$ 0,00');
  const [dataVencimento, setDataVencimento] = useState('');
  const [dataPagamento, setDataPagamento] = useState('');
  const [dataApuracao, setDataApuracao] = useState('');
  const [dateError, setDateError] = useState('');

  const sortedImpostos = useMemo(() => {
    return [...data.impostos].sort((a, b) => {
      const dateA = parseDate(a.dataVencimento);
      const dateB = parseDate(b.dataVencimento);
      if (!dateA || !dateB) return 0;
      return dateA.getTime() - dateB.getTime();
    });
  }, [data.impostos]);

  const total = useMemo(() => {
    return data.impostos.reduce((sum, i) => sum + i.valor, 0);
  }, [data.impostos]);

  const resetForm = () => {
    setTipoImposto('Simples Nacional');
    setValorInput('R$ 0,00');
    setDataVencimento('');
    setDataPagamento('');
    setDataApuracao('');
    setDateError('');
    setEditingId(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!isValidDate(dataVencimento)) {
      setDateError('Data de vencimento não existente ou não suportada. Verifique a data correta.');
      return;
    }
    
    if (dataPagamento && !isValidDate(dataPagamento)) {
      setDateError('Data de pagamento não existente ou não suportada. Verifique a data correta.');
      return;
    }
    
    if (dataApuracao && !isValidDate(dataApuracao)) {
      setDateError('Data de apuração não existente ou não suportada. Verifique a data correta.');
      return;
    }
    
    const valor = parseCurrency(valorInput);
    
    const impostoData = {
      tipo: tipoImposto,
      valor,
      dataVencimento,
      dataPagamento: dataPagamento || undefined,
      dataApuracao: dataApuracao || undefined,
    };
    
    if (editingId) {
      updateImposto(editingId, impostoData);
    } else {
      addImposto(impostoData);
    }
    
    resetForm();
    setDialogOpen(false);
  };

  const handleEdit = (imposto: typeof data.impostos[0]) => {
    setEditingId(imposto.id);
    setTipoImposto(imposto.tipo);
    setValorInput(maskCurrency((imposto.valor * 100).toString()));
    setDataVencimento(imposto.dataVencimento);
    setDataPagamento(imposto.dataPagamento || '');
    setDataApuracao(imposto.dataApuracao || '');
    setDateError('');
    setDialogOpen(true);
  };

  const handleMarkAsPaid = (imposto: typeof data.impostos[0]) => {
    const hoje = new Date();
    const day = hoje.getDate().toString().padStart(2, '0');
    const month = (hoje.getMonth() + 1).toString().padStart(2, '0');
    const year = hoje.getFullYear();
    updateImposto(imposto.id, { dataPagamento: `${day}/${month}/${year}` });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <h2 className="text-2xl lg:text-3xl font-bold text-slate-800">Pagamento de Impostos e Tributos</h2>
        <Dialog open={dialogOpen} onOpenChange={(open) => { setDialogOpen(open); if (!open) resetForm(); }}>
          <DialogTrigger asChild>
            <Button className="gap-2 bg-emerald-600 hover:bg-emerald-700">
              <Plus size={18} />
              Novo Imposto
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{editingId ? 'Editar Imposto' : 'Novo Imposto'}</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <Label>Tipo de Imposto</Label>
                <Select value={tipoImposto} onValueChange={setTipoImposto}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {tiposImposto.map(t => (
                      <SelectItem key={t} value={t}>{t}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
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
                <Label>Data Vencimento</Label>
                <Input 
                  placeholder="dd/mm/aaaa"
                  value={dataVencimento}
                  onChange={(e) => {
                    setDataVencimento(maskDate(e.target.value));
                    setDateError('');
                  }}
                  maxLength={10}
                  required
                />
              </div>
              <div>
                <Label>Data Pagamento (opcional)</Label>
                <Input 
                  placeholder="dd/mm/aaaa"
                  value={dataPagamento}
                  onChange={(e) => {
                    setDataPagamento(maskDate(e.target.value));
                    setDateError('');
                  }}
                  maxLength={10}
                />
              </div>
              <div>
                <Label>Data Apuração (opcional)</Label>
                <Input 
                  placeholder="dd/mm/aaaa"
                  value={dataApuracao}
                  onChange={(e) => {
                    setDataApuracao(maskDate(e.target.value));
                    setDateError('');
                  }}
                  maxLength={10}
                />
              </div>
              {dateError && <p className="text-sm text-red-500">{dateError}</p>}
              <Button type="submit" className="w-full bg-emerald-600 hover:bg-emerald-700">
                {editingId ? 'Salvar Alterações' : 'Adicionar Imposto'}
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Tabela */}
      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Tipo</TableHead>
                <TableHead className="text-right">Valor</TableHead>
                <TableHead>Vencimento</TableHead>
                <TableHead>Pagamento</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="w-32">Ações</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {sortedImpostos.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="text-center text-slate-500 py-8">
                    Nenhum imposto cadastrado.
                  </TableCell>
                </TableRow>
              ) : (
                sortedImpostos.map(imposto => {
                  const isPago = !!imposto.dataPagamento;
                  const alert = !isPago ? getAlertStatus(imposto.dataVencimento) : null;
                  
                  return (
                    <TableRow key={imposto.id} className={alert?.color.includes('red-900') ? 'bg-red-50' : ''}>
                      <TableCell className="font-medium">{imposto.tipo}</TableCell>
                      <TableCell className="text-right font-medium">
                        {formatCurrency(imposto.valor)}
                      </TableCell>
                      <TableCell>{imposto.dataVencimento}</TableCell>
                      <TableCell>{imposto.dataPagamento || '-'}</TableCell>
                      <TableCell>
                        <div className="flex flex-col gap-1">
                          <Badge variant={isPago ? 'default' : 'secondary'} className={isPago ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}>
                            {isPago ? 'Pago' : 'A pagar'}
                          </Badge>
                          {alert && (
                            <Badge className={alert.color}>{alert.text}</Badge>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex gap-1">
                          {!isPago && (
                            <Button 
                              variant="ghost" 
                              size="sm"
                              onClick={() => handleMarkAsPaid(imposto)}
                              className="text-emerald-600 hover:text-emerald-700"
                              title="Marcar como pago"
                            >
                              <CheckCircle2 size={16} />
                            </Button>
                          )}
                          <Button 
                            variant="ghost" 
                            size="sm"
                            onClick={() => handleEdit(imposto)}
                          >
                            <Pencil size={16} />
                          </Button>
                          <Button 
                            variant="ghost" 
                            size="sm"
                            onClick={() => deleteImposto(imposto.id)}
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
              <TableRow className="bg-slate-100">
                <TableCell className="font-bold text-slate-700">TOTAL</TableCell>
                <TableCell className="text-right font-bold text-slate-800 text-lg">
                  {formatCurrency(total)}
                </TableCell>
                <TableCell colSpan={4} />
              </TableRow>
            </TableFooter>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
};
