import { useState, useMemo } from 'react';
import { useApp } from '../lib/context';
import { formatCurrency, maskCurrency, maskDate, parseCurrency, isValidDate, parseDate, getAlertStatus, generateId } from '../lib/store';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TableFooter } from '@/components/ui/table';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Plus, Trash2, CheckCircle2, CalendarClock, ChevronDown, ChevronUp } from 'lucide-react';

const tiposImposto = [
  'IRPJ', 'CSLL', 'PIS', 'COFINS', 'ISS', 'ICMS', 
  'Simples Nacional', 'INSS', 'FGTS', 'DAS', 
  'Parcelamento Federal', 'Parcelamento Estadual', 'Outros'
];

export const Parcelamentos = () => {
  const { data, addParcelamento, deleteParcelamento, updateParcelamento } = useApp();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  
  const [tipoImposto, setTipoImposto] = useState('Parcelamento Federal');
  const [valorTotalInput, setValorTotalInput] = useState('R$ 0,00');
  const [numeroParcelas, setNumeroParcelas] = useState('12');
  const [vencimentoPrimeira, setVencimentoPrimeira] = useState('');
  const [dateError, setDateError] = useState('');

  const valorParcela = useMemo(() => {
    const total = parseCurrency(valorTotalInput);
    const parcelas = parseInt(numeroParcelas) || 1;
    return total / parcelas;
  }, [valorTotalInput, numeroParcelas]);

  const totais = useMemo(() => {
    let totalGeral = 0;
    let totalPago = 0;
    let totalPendente = 0;
    
    data.parcelamentos.forEach(p => {
      p.parcelas.forEach(parc => {
        totalGeral += parc.valor;
        if (parc.status === 'Paga') {
          totalPago += parc.valor;
        } else {
          totalPendente += parc.valor;
        }
      });
    });
    
    return { totalGeral, totalPago, totalPendente };
  }, [data.parcelamentos]);

  const resetForm = () => {
    setTipoImposto('Parcelamento Federal');
    setValorTotalInput('R$ 0,00');
    setNumeroParcelas('12');
    setVencimentoPrimeira('');
    setDateError('');
  };

  const generateParcelas = (valorTotal: number, qtdParcelas: number, primeiroVencimento: string) => {
    const valor = valorTotal / qtdParcelas;
    const parcelas = [];
    const baseDate = parseDate(primeiroVencimento);
    
    if (!baseDate) return [];
    
    for (let i = 0; i < qtdParcelas; i++) {
      const vencDate = new Date(baseDate);
      vencDate.setMonth(vencDate.getMonth() + i);
      
      const day = vencDate.getDate().toString().padStart(2, '0');
      const month = (vencDate.getMonth() + 1).toString().padStart(2, '0');
      const year = vencDate.getFullYear();
      
      parcelas.push({
        id: generateId(),
        numero: i + 1,
        valor,
        dataVencimento: `${day}/${month}/${year}`,
        status: 'Pendente' as const,
      });
    }
    
    return parcelas;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!isValidDate(vencimentoPrimeira)) {
      setDateError('Data não existente ou não suportada. Verifique a data correta.');
      return;
    }
    
    const valorTotal = parseCurrency(valorTotalInput);
    const qtdParcelas = parseInt(numeroParcelas) || 1;
    const parcelas = generateParcelas(valorTotal, qtdParcelas, vencimentoPrimeira);
    
    addParcelamento({
      tipoImposto,
      valorTotal,
      numeroParcelas: qtdParcelas,
      valorParcela: valorTotal / qtdParcelas,
      vencimentoProximaParcela: vencimentoPrimeira,
      parcelas,
    });
    
    resetForm();
    setDialogOpen(false);
  };

  const handleMarkParcelaPaid = (parcelamentoId: string, parcelaId: string) => {
    const parcelamento = data.parcelamentos.find(p => p.id === parcelamentoId);
    if (!parcelamento) return;
    
    const hoje = new Date();
    const day = hoje.getDate().toString().padStart(2, '0');
    const month = (hoje.getMonth() + 1).toString().padStart(2, '0');
    const year = hoje.getFullYear();
    
    const updatedParcelas = parcelamento.parcelas.map(p => 
      p.id === parcelaId 
        ? { ...p, status: 'Paga' as const, dataPagamento: `${day}/${month}/${year}` }
        : p
    );
    
    // Atualizar próximo vencimento
    const proximaPendente = updatedParcelas.find(p => p.status === 'Pendente');
    
    updateParcelamento(parcelamentoId, { 
      parcelas: updatedParcelas,
      vencimentoProximaParcela: proximaPendente?.dataVencimento || parcelamento.vencimentoProximaParcela
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3">
          <CalendarClock className="h-8 w-8 text-indigo-500" />
          <h2 className="text-2xl lg:text-3xl font-bold text-slate-800">Parcelamento de Impostos</h2>
        </div>
        <Dialog open={dialogOpen} onOpenChange={(open) => { setDialogOpen(open); if (!open) resetForm(); }}>
          <DialogTrigger asChild>
            <Button className="gap-2 bg-emerald-600 hover:bg-emerald-700">
              <Plus size={18} />
              Novo Parcelamento
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Novo Parcelamento</DialogTitle>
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
                <Label>Valor Total Parcelado (R$)</Label>
                <Input 
                  value={valorTotalInput}
                  onChange={(e) => setValorTotalInput(maskCurrency(e.target.value))}
                  required
                />
              </div>
              <div>
                <Label>Número de Parcelas</Label>
                <Input 
                  type="number"
                  min="1"
                  max="120"
                  value={numeroParcelas}
                  onChange={(e) => setNumeroParcelas(e.target.value)}
                  required
                />
              </div>
              <div>
                <Label>Valor por Parcela (calculado)</Label>
                <Input 
                  value={formatCurrency(valorParcela)}
                  disabled
                  className="bg-slate-100"
                />
              </div>
              <div>
                <Label>Vencimento da Primeira Parcela</Label>
                <Input 
                  placeholder="dd/mm/aaaa"
                  value={vencimentoPrimeira}
                  onChange={(e) => {
                    setVencimentoPrimeira(maskDate(e.target.value));
                    setDateError('');
                  }}
                  maxLength={10}
                  required
                />
                {dateError && <p className="text-sm text-red-500 mt-1">{dateError}</p>}
              </div>
              <Button type="submit" className="w-full bg-emerald-600 hover:bg-emerald-700">
                Criar Parcelamento
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Cards de Resumo */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="bg-gradient-to-br from-indigo-500 to-indigo-600 text-white border-0">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-indigo-100">Total Geral</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">{formatCurrency(totais.totalGeral)}</p>
          </CardContent>
        </Card>
        <Card className="bg-gradient-to-br from-emerald-500 to-emerald-600 text-white border-0">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-emerald-100">Total Pago</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">{formatCurrency(totais.totalPago)}</p>
          </CardContent>
        </Card>
        <Card className="bg-gradient-to-br from-amber-500 to-amber-600 text-white border-0">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-amber-100">Total Pendente</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">{formatCurrency(totais.totalPendente)}</p>
          </CardContent>
        </Card>
      </div>

      {/* Lista de Parcelamentos */}
      {data.parcelamentos.length === 0 ? (
        <Card>
          <CardContent className="py-8 text-center text-slate-500">
            Nenhum parcelamento cadastrado.
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {data.parcelamentos.map(parcelamento => {
            const isExpanded = expandedId === parcelamento.id;
            const parcelasPagas = parcelamento.parcelas.filter(p => p.status === 'Paga').length;
            const proximaVencendo = parcelamento.parcelas.find(p => p.status === 'Pendente');
            const alert = proximaVencendo ? getAlertStatus(proximaVencendo.dataVencimento) : null;
            
            return (
              <Card key={parcelamento.id}>
                <CardHeader 
                  className="cursor-pointer hover:bg-slate-50 transition-colors"
                  onClick={() => setExpandedId(isExpanded ? null : parcelamento.id)}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div>
                        <CardTitle className="text-lg">{parcelamento.tipoImposto}</CardTitle>
                        <p className="text-sm text-slate-500 mt-1">
                          {parcelasPagas}/{parcelamento.numeroParcelas} parcelas pagas • 
                          Valor parcela: {formatCurrency(parcelamento.valorParcela)}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                      {alert && (
                        <Badge className={alert.color}>{alert.text}</Badge>
                      )}
                      <Button 
                        variant="ghost" 
                        size="sm"
                        onClick={(e) => { e.stopPropagation(); deleteParcelamento(parcelamento.id); }}
                        className="text-red-500 hover:text-red-700"
                      >
                        <Trash2 size={16} />
                      </Button>
                      {isExpanded ? <ChevronUp size={20} /> : <ChevronDown size={20} />}
                    </div>
                  </div>
                </CardHeader>
                
                {isExpanded && (
                  <CardContent className="pt-0">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Parcela</TableHead>
                          <TableHead className="text-right">Valor</TableHead>
                          <TableHead>Vencimento</TableHead>
                          <TableHead>Pagamento</TableHead>
                          <TableHead>Status</TableHead>
                          <TableHead className="w-20">Ação</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {parcelamento.parcelas.map(parcela => {
                          const parcelaAlert = parcela.status === 'Pendente' ? getAlertStatus(parcela.dataVencimento) : null;
                          return (
                            <TableRow key={parcela.id}>
                              <TableCell className="font-medium">{parcela.numero}ª parcela</TableCell>
                              <TableCell className="text-right">{formatCurrency(parcela.valor)}</TableCell>
                              <TableCell>{parcela.dataVencimento}</TableCell>
                              <TableCell>{parcela.dataPagamento || '-'}</TableCell>
                              <TableCell>
                                <div className="flex flex-col gap-1">
                                  <Badge 
                                    variant={parcela.status === 'Paga' ? 'default' : 'secondary'}
                                    className={parcela.status === 'Paga' ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}
                                  >
                                    {parcela.status}
                                  </Badge>
                                  {parcelaAlert && (
                                    <Badge className={parcelaAlert.color}>{parcelaAlert.text}</Badge>
                                  )}
                                </div>
                              </TableCell>
                              <TableCell>
                                {parcela.status === 'Pendente' && (
                                  <Button 
                                    variant="ghost" 
                                    size="sm"
                                    onClick={() => handleMarkParcelaPaid(parcelamento.id, parcela.id)}
                                    className="text-emerald-600 hover:text-emerald-700"
                                    title="Marcar como paga"
                                  >
                                    <CheckCircle2 size={16} />
                                  </Button>
                                )}
                              </TableCell>
                            </TableRow>
                          );
                        })}
                      </TableBody>
                      <TableFooter>
                        <TableRow className="bg-indigo-50">
                          <TableCell className="font-bold">TOTAL</TableCell>
                          <TableCell className="text-right font-bold text-indigo-700">
                            {formatCurrency(parcelamento.valorTotal)}
                          </TableCell>
                          <TableCell colSpan={4} />
                        </TableRow>
                      </TableFooter>
                    </Table>
                  </CardContent>
                )}
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
};
