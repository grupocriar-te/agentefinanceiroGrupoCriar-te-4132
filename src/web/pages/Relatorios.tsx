import { useState, useMemo } from 'react';
import { useApp } from '../lib/context';
import { formatCurrency, getDateMonthYear, parseDate, parseBRL } from '../lib/store';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TableFooter } from '@/components/ui/table';
import { FileBarChart2, TrendingUp, TrendingDown, Minus } from 'lucide-react';

const months = [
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

const currentYear = new Date().getFullYear();
const years = Array.from({ length: 5 }, (_, i) => (currentYear - 2 + i).toString());

export const Relatorios = () => {
  const { data } = useApp();
  const [selectedYear, setSelectedYear] = useState(currentYear.toString());

  // Fluxo de caixa por mês
  // SALDO = ENTRADAS - IMPOSTOS_PAGOS - DESPESAS_PAGAS
  // Impostos: SOMENTE PAGOS (dataPagamento preenchida), agrupados por data_pagamento
  // Despesas: SOMENTE PAGAS (status='Pago'), agrupadas por data
  const fluxoCaixaMensal = useMemo(() => {
    const year = parseInt(selectedYear);
    
    return months.map(m => {
      const month = parseInt(m.value);
      
      // Entradas: campo valor por data
      const entradas = data.entradas
        .filter(e => {
          const d = getDateMonthYear(e.data);
          return d && d.month === month && d.year === year;
        })
        .reduce((sum, e) => sum + parseBRL(e.valor), 0);
      
      // Despesas: SOMENTE PAGAS (status='Pago'), agrupadas por data
      const despesas = data.despesas
        .filter(d => {
          if (d.status !== 'Pago') return false;
          const dt = getDateMonthYear(d.data);
          return dt && dt.month === month && dt.year === year;
        })
        .reduce((sum, d) => sum + parseBRL(d.valor), 0);
      
      // Impostos: SOMENTE PAGOS (dataPagamento preenchida), agrupados por dataPagamento
      const impostos = data.impostos
        .filter(i => {
          if (!i.dataPagamento) return false;
          const d = getDateMonthYear(i.dataPagamento);
          return d && d.month === month && d.year === year;
        })
        .reduce((sum, i) => sum + parseBRL(i.valor), 0);
      
      const saldo = entradas - impostos - despesas;
      
      return {
        mes: m.label,
        entradas,
        despesas,
        impostos,
        saldo,
      };
    });
  }, [data, selectedYear]);

  const totaisFluxo = useMemo(() => {
    return fluxoCaixaMensal.reduce(
      (acc, m) => ({
        entradas: acc.entradas + m.entradas,
        despesas: acc.despesas + m.despesas,
        impostos: acc.impostos + m.impostos,
        saldo: acc.saldo + m.saldo,
      }),
      { entradas: 0, despesas: 0, impostos: 0, saldo: 0 }
    );
  }, [fluxoCaixaMensal]);

  // Top despesas por categoria (considera todas as despesas do ano para visão geral)
  const despesasPorCategoria = useMemo(() => {
    const year = parseInt(selectedYear);
    const map = new Map<string, number>();
    
    data.despesas
      .filter(d => {
        const dt = getDateMonthYear(d.data);
        return dt && dt.year === year;
      })
      .forEach(d => {
        const categoria = data.categorias.find(c => c.id === d.categoriaId)?.nome || 'Sem categoria';
        map.set(categoria, (map.get(categoria) || 0) + parseBRL(d.valor));
      });
    
    return Array.from(map.entries())
      .map(([categoria, total]) => ({ categoria, total }))
      .sort((a, b) => b.total - a.total);
  }, [data, selectedYear]);

  // Impostos: competência vs pagamento
  const impostosPorTipo = useMemo(() => {
    const year = parseInt(selectedYear);
    const map = new Map<string, { competencia: number; pago: number }>();
    
    data.impostos.forEach(i => {
      // Verificar se o vencimento é do ano selecionado (competência)
      const venc = getDateMonthYear(i.dataVencimento);
      const pag = i.dataPagamento ? getDateMonthYear(i.dataPagamento) : null;
      
      if (!map.has(i.tipo)) {
        map.set(i.tipo, { competencia: 0, pago: 0 });
      }
      
      const entry = map.get(i.tipo)!;
      const valorNum = parseBRL(i.valor);
      
      if (venc && venc.year === year) {
        entry.competencia += valorNum;
      }
      
      if (pag && pag.year === year) {
        entry.pago += valorNum;
      }
    });
    
    return Array.from(map.entries())
      .map(([tipo, valores]) => ({ tipo, ...valores }))
      .filter(i => i.competencia > 0 || i.pago > 0)
      .sort((a, b) => b.pago - a.pago);
  }, [data, selectedYear]);

  const totaisImpostos = useMemo(() => {
    return impostosPorTipo.reduce(
      (acc, i) => ({
        competencia: acc.competencia + i.competencia,
        pago: acc.pago + i.pago,
      }),
      { competencia: 0, pago: 0 }
    );
  }, [impostosPorTipo]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center gap-3">
          <FileBarChart2 className="h-8 w-8 text-violet-500" />
          <h2 className="text-2xl lg:text-3xl font-bold text-slate-800">Relatórios</h2>
        </div>
        <Select value={selectedYear} onValueChange={setSelectedYear}>
          <SelectTrigger className="w-28">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {years.map(y => (
              <SelectItem key={y} value={y}>{y}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {/* Fluxo de Caixa */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Fluxo de Caixa Mensal - {selectedYear}</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Mês</TableHead>
                <TableHead className="text-right">Entradas</TableHead>
                <TableHead className="text-right">Despesas</TableHead>
                <TableHead className="text-right">Impostos</TableHead>
                <TableHead className="text-right">Saldo</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {fluxoCaixaMensal.map((item, idx) => (
                <TableRow key={idx} className={item.saldo < 0 ? 'bg-red-50' : ''}>
                  <TableCell className="font-medium">{item.mes}</TableCell>
                  <TableCell className="text-right text-emerald-600">
                    {item.entradas > 0 ? formatCurrency(item.entradas) : '-'}
                  </TableCell>
                  <TableCell className="text-right text-rose-600">
                    {item.despesas > 0 ? formatCurrency(item.despesas) : '-'}
                  </TableCell>
                  <TableCell className="text-right text-amber-600">
                    {item.impostos > 0 ? formatCurrency(item.impostos) : '-'}
                  </TableCell>
                  <TableCell className={`text-right font-semibold ${item.saldo >= 0 ? 'text-emerald-700' : 'text-red-700'}`}>
                    <span className="flex items-center justify-end gap-1">
                      {item.saldo > 0 && <TrendingUp size={14} />}
                      {item.saldo < 0 && <TrendingDown size={14} />}
                      {item.saldo === 0 && <Minus size={14} />}
                      {item.saldo !== 0 ? formatCurrency(item.saldo) : '-'}
                    </span>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
            <TableFooter>
              <TableRow className="bg-slate-100">
                <TableCell className="font-bold">TOTAL ANUAL</TableCell>
                <TableCell className="text-right font-bold text-emerald-700">
                  {formatCurrency(totaisFluxo.entradas)}
                </TableCell>
                <TableCell className="text-right font-bold text-rose-700">
                  {formatCurrency(totaisFluxo.despesas)}
                </TableCell>
                <TableCell className="text-right font-bold text-amber-700">
                  {formatCurrency(totaisFluxo.impostos)}
                </TableCell>
                <TableCell className={`text-right font-bold text-lg ${totaisFluxo.saldo >= 0 ? 'text-emerald-700' : 'text-red-700'}`}>
                  {formatCurrency(totaisFluxo.saldo)}
                </TableCell>
              </TableRow>
            </TableFooter>
          </Table>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top Despesas por Categoria */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Top Despesas por Categoria</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Categoria</TableHead>
                  <TableHead className="text-right">Total</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {despesasPorCategoria.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={2} className="text-center text-slate-500 py-8">
                      Nenhuma despesa no período.
                    </TableCell>
                  </TableRow>
                ) : (
                  despesasPorCategoria.map((item, idx) => (
                    <TableRow key={idx}>
                      <TableCell className="font-medium">{item.categoria}</TableCell>
                      <TableCell className="text-right font-medium text-rose-600">
                        {formatCurrency(item.total)}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
              {despesasPorCategoria.length > 0 && (
                <TableFooter>
                  <TableRow className="bg-rose-50">
                    <TableCell className="font-bold">TOTAL</TableCell>
                    <TableCell className="text-right font-bold text-rose-700">
                      {formatCurrency(despesasPorCategoria.reduce((s, i) => s + i.total, 0))}
                    </TableCell>
                  </TableRow>
                </TableFooter>
              )}
            </Table>
          </CardContent>
        </Card>

        {/* Impostos: Competência vs Pagamento */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Impostos: Competência vs Pagamento</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Tipo</TableHead>
                  <TableHead className="text-right">Competência</TableHead>
                  <TableHead className="text-right">Pago</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {impostosPorTipo.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={3} className="text-center text-slate-500 py-8">
                      Nenhum imposto no período.
                    </TableCell>
                  </TableRow>
                ) : (
                  impostosPorTipo.map((item, idx) => (
                    <TableRow key={idx}>
                      <TableCell className="font-medium">{item.tipo}</TableCell>
                      <TableCell className="text-right text-amber-600">
                        {item.competencia > 0 ? formatCurrency(item.competencia) : '-'}
                      </TableCell>
                      <TableCell className="text-right text-emerald-600">
                        {item.pago > 0 ? formatCurrency(item.pago) : '-'}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
              {impostosPorTipo.length > 0 && (
                <TableFooter>
                  <TableRow className="bg-amber-50">
                    <TableCell className="font-bold">TOTAL</TableCell>
                    <TableCell className="text-right font-bold text-amber-700">
                      {formatCurrency(totaisImpostos.competencia)}
                    </TableCell>
                    <TableCell className="text-right font-bold text-emerald-700">
                      {formatCurrency(totaisImpostos.pago)}
                    </TableCell>
                  </TableRow>
                </TableFooter>
              )}
            </Table>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};
