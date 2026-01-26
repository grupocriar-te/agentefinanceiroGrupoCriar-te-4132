import { useMemo, useState } from 'react';
import { useApp } from '../lib/context';
import { formatCurrency, getDateMonthYear, getCurrentMonthYear, getAlertStatus, parseDate } from '../lib/store';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { TrendingUp, TrendingDown, Receipt, CheckCircle2, Wallet, AlertTriangle } from 'lucide-react';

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

export const Dashboard = () => {
  const { data } = useApp();
  const current = getCurrentMonthYear();
  const [selectedMonth, setSelectedMonth] = useState(current.month.toString());
  const [selectedYear, setSelectedYear] = useState(current.year.toString());

  const stats = useMemo(() => {
    const month = parseInt(selectedMonth);
    const year = parseInt(selectedYear);

    // Total Entradas
    const totalEntradas = data.entradas
      .filter(e => {
        const d = getDateMonthYear(e.data);
        return d && d.month === month && d.year === year;
      })
      .reduce((sum, e) => sum + e.valor, 0);

    // Total Despesas
    const totalDespesas = data.despesas
      .filter(d => {
        const dt = getDateMonthYear(d.data);
        return dt && dt.month === month && dt.year === year;
      })
      .reduce((sum, d) => sum + d.valor, 0);

    // Impostos a Pagar (sem data de pagamento, vencimento no período)
    const impostosAPagar = data.impostos
      .filter(i => {
        if (i.dataPagamento) return false;
        const d = getDateMonthYear(i.dataVencimento);
        return d && d.month === month && d.year === year;
      })
      .reduce((sum, i) => sum + i.valor, 0);

    // Impostos Pagos (com data de pagamento no período)
    const impostosPagos = data.impostos
      .filter(i => {
        if (!i.dataPagamento) return false;
        const d = getDateMonthYear(i.dataPagamento);
        return d && d.month === month && d.year === year;
      })
      .reduce((sum, i) => sum + i.valor, 0);

    const saldo = totalEntradas - totalDespesas - impostosPagos;

    return { totalEntradas, totalDespesas, impostosAPagar, impostosPagos, saldo };
  }, [data, selectedMonth, selectedYear]);

  // Impostos vencendo (próximos 7 dias)
  const impostosVencendo = useMemo(() => {
    return data.impostos
      .filter(i => !i.dataPagamento)
      .map(i => ({ ...i, alert: getAlertStatus(i.dataVencimento) }))
      .filter(i => i.alert !== null)
      .sort((a, b) => {
        const dateA = parseDate(a.dataVencimento);
        const dateB = parseDate(b.dataVencimento);
        if (!dateA || !dateB) return 0;
        return dateA.getTime() - dateB.getTime();
      })
      .slice(0, 5);
  }, [data.impostos]);

  // Últimos lançamentos (entradas + despesas mais recentes)
  const ultimosLancamentos = useMemo(() => {
    const entradas = data.entradas.map(e => ({
      id: e.id,
      tipo: 'entrada' as const,
      descricao: e.tipoEntrada,
      valor: e.valor,
      data: e.data,
    }));
    const despesas = data.despesas.map(d => ({
      id: d.id,
      tipo: 'despesa' as const,
      descricao: d.tipo,
      valor: d.valor,
      data: d.data,
    }));
    return [...entradas, ...despesas]
      .sort((a, b) => {
        const dateA = parseDate(a.data);
        const dateB = parseDate(b.data);
        if (!dateA || !dateB) return 0;
        return dateB.getTime() - dateA.getTime();
      })
      .slice(0, 8);
  }, [data.entradas, data.despesas]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <h2 className="text-2xl lg:text-3xl font-bold text-slate-800">Dashboard</h2>
        <div className="flex gap-2">
          <Select value={selectedMonth} onValueChange={setSelectedMonth}>
            <SelectTrigger className="w-32">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {months.map(m => (
                <SelectItem key={m.value} value={m.value}>{m.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={selectedYear} onValueChange={setSelectedYear}>
            <SelectTrigger className="w-24">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {years.map(y => (
                <SelectItem key={y} value={y}>{y}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Cards de Resumo */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        <Card className="bg-gradient-to-br from-emerald-500 to-emerald-600 text-white border-0">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-emerald-100">Total Entradas</CardTitle>
            <TrendingUp className="h-5 w-5 text-emerald-200" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatCurrency(stats.totalEntradas)}</div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-rose-500 to-rose-600 text-white border-0">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-rose-100">Total Despesas</CardTitle>
            <TrendingDown className="h-5 w-5 text-rose-200" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatCurrency(stats.totalDespesas)}</div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-amber-500 to-amber-600 text-white border-0">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-amber-100">Impostos a Pagar</CardTitle>
            <Receipt className="h-5 w-5 text-amber-200" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatCurrency(stats.impostosAPagar)}</div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-sky-500 to-sky-600 text-white border-0">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-sky-100">Impostos Pagos</CardTitle>
            <CheckCircle2 className="h-5 w-5 text-sky-200" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatCurrency(stats.impostosPagos)}</div>
          </CardContent>
        </Card>

        <Card className={`border-0 ${stats.saldo >= 0 ? 'bg-gradient-to-br from-teal-500 to-teal-600' : 'bg-gradient-to-br from-red-600 to-red-700'} text-white`}>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium opacity-80">Saldo</CardTitle>
            <Wallet className="h-5 w-5 opacity-70" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatCurrency(stats.saldo)}</div>
          </CardContent>
        </Card>
      </div>

      {/* Listas de Resumo */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Impostos Vencendo */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-lg">
              <AlertTriangle className="h-5 w-5 text-amber-500" />
              Impostos Vencendo
            </CardTitle>
          </CardHeader>
          <CardContent>
            {impostosVencendo.length === 0 ? (
              <p className="text-slate-500 text-sm">Nenhum imposto próximo do vencimento.</p>
            ) : (
              <ul className="space-y-3">
                {impostosVencendo.map(imp => (
                  <li key={imp.id} className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
                    <div>
                      <p className="font-medium text-slate-700">{imp.tipo}</p>
                      <p className="text-sm text-slate-500">{imp.dataVencimento}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-semibold text-slate-800">{formatCurrency(imp.valor)}</p>
                      {imp.alert && (
                        <Badge className={imp.alert.color}>{imp.alert.text}</Badge>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        {/* Últimos Lançamentos */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Últimos Lançamentos</CardTitle>
          </CardHeader>
          <CardContent>
            {ultimosLancamentos.length === 0 ? (
              <p className="text-slate-500 text-sm">Nenhum lançamento registrado.</p>
            ) : (
              <ul className="space-y-3">
                {ultimosLancamentos.map(item => (
                  <li key={item.id} className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
                    <div>
                      <p className="font-medium text-slate-700">{item.descricao}</p>
                      <p className="text-sm text-slate-500">{item.data}</p>
                    </div>
                    <p className={`font-semibold ${item.tipo === 'entrada' ? 'text-emerald-600' : 'text-rose-600'}`}>
                      {item.tipo === 'entrada' ? '+' : '-'} {formatCurrency(item.valor)}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};
