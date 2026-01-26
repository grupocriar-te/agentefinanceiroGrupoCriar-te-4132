import { useMemo } from 'react';
import { useApp } from '../lib/context';
import { formatCurrency, parseDate } from '../lib/store';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TableFooter } from '@/components/ui/table';
import { CheckCircle2 } from 'lucide-react';

export const ImpostosPagos = () => {
  const { data } = useApp();

  const impostosPagos = useMemo(() => {
    return data.impostos
      .filter(i => !!i.dataPagamento)
      .sort((a, b) => {
        const dateA = parseDate(a.dataPagamento!);
        const dateB = parseDate(b.dataPagamento!);
        if (!dateA || !dateB) return 0;
        return dateB.getTime() - dateA.getTime();
      });
  }, [data.impostos]);

  const total = useMemo(() => {
    return impostosPagos.reduce((sum, i) => sum + i.valor, 0);
  }, [impostosPagos]);

  // Resumo por tipo de imposto
  const resumoPorTipo = useMemo(() => {
    const map = new Map<string, { total: number; ultimaData: string }>();
    
    impostosPagos.forEach(i => {
      const existing = map.get(i.tipo);
      const dataRef = i.dataApuracao || i.dataPagamento!;
      
      if (existing) {
        existing.total += i.valor;
        // Comparar datas para pegar a mais recente
        const existingDate = parseDate(existing.ultimaData);
        const newDate = parseDate(dataRef);
        if (newDate && existingDate && newDate > existingDate) {
          existing.ultimaData = dataRef;
        }
      } else {
        map.set(i.tipo, { total: i.valor, ultimaData: dataRef });
      }
    });
    
    return Array.from(map.entries()).map(([tipo, data]) => ({
      tipo,
      total: data.total,
      ultimaApuracao: data.ultimaData,
    }));
  }, [impostosPagos]);

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <CheckCircle2 className="h-8 w-8 text-emerald-500" />
        <h2 className="text-2xl lg:text-3xl font-bold text-slate-800">Impostos Pagos</h2>
      </div>

      <p className="text-slate-600">
        Visão consolidada dos impostos com status "Pago". Esta lista é atualizada automaticamente 
        com base nos impostos marcados como pagos no módulo Pagamento de Impostos e Tributos.
      </p>

      {/* Resumo por Tipo */}
      {resumoPorTipo.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Resumo por Tipo de Imposto</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Tipo</TableHead>
                  <TableHead className="text-right">Total Pago</TableHead>
                  <TableHead>Última Apuração</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {resumoPorTipo.map(item => (
                  <TableRow key={item.tipo}>
                    <TableCell className="font-medium">{item.tipo}</TableCell>
                    <TableCell className="text-right font-medium text-emerald-600">
                      {formatCurrency(item.total)}
                    </TableCell>
                    <TableCell>{item.ultimaApuracao}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
              <TableFooter>
                <TableRow className="bg-emerald-50">
                  <TableCell className="font-bold text-slate-700">TOTAL GERAL</TableCell>
                  <TableCell className="text-right font-bold text-emerald-700 text-lg">
                    {formatCurrency(total)}
                  </TableCell>
                  <TableCell />
                </TableRow>
              </TableFooter>
            </Table>
          </CardContent>
        </Card>
      )}

      {/* Lista Completa */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Lista Completa</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Tipo</TableHead>
                <TableHead className="text-right">Valor</TableHead>
                <TableHead>Data Pagamento</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {impostosPagos.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={3} className="text-center text-slate-500 py-8">
                    Nenhum imposto pago registrado.
                  </TableCell>
                </TableRow>
              ) : (
                impostosPagos.map(imposto => (
                  <TableRow key={imposto.id}>
                    <TableCell className="font-medium">{imposto.tipo}</TableCell>
                    <TableCell className="text-right font-medium text-emerald-600">
                      {formatCurrency(imposto.valor)}
                    </TableCell>
                    <TableCell>{imposto.dataPagamento}</TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
            <TableFooter>
              <TableRow className="bg-emerald-50">
                <TableCell className="font-bold text-slate-700">TOTAL GERAL</TableCell>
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
