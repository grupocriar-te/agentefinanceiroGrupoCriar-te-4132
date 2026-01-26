import { useMemo } from 'react';
import { useApp } from '../lib/context';
import { formatCurrency, getAlertStatus, parseDate } from '../lib/store';
import { Card, CardContent } from '@/components/ui/card';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow, TableFooter } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { AlertCircle } from 'lucide-react';

export const ImpostosAPagar = () => {
  const { data } = useApp();

  const impostosAPagar = useMemo(() => {
    return data.impostos
      .filter(i => !i.dataPagamento)
      .sort((a, b) => {
        const dateA = parseDate(a.dataVencimento);
        const dateB = parseDate(b.dataVencimento);
        if (!dateA || !dateB) return 0;
        return dateA.getTime() - dateB.getTime();
      });
  }, [data.impostos]);

  const total = useMemo(() => {
    return impostosAPagar.reduce((sum, i) => sum + i.valor, 0);
  }, [impostosAPagar]);

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <AlertCircle className="h-8 w-8 text-amber-500" />
        <h2 className="text-2xl lg:text-3xl font-bold text-slate-800">Impostos a Pagar</h2>
      </div>

      <p className="text-slate-600">
        Visão consolidada dos impostos com status "A pagar". Esta lista é atualizada automaticamente 
        com base nos impostos cadastrados no módulo Pagamento de Impostos e Tributos.
      </p>

      {/* Tabela */}
      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Tipo</TableHead>
                <TableHead className="text-right">Valor</TableHead>
                <TableHead>Vencimento</TableHead>
                <TableHead>Alerta</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {impostosAPagar.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={4} className="text-center text-slate-500 py-8">
                    Nenhum imposto a pagar no momento. 🎉
                  </TableCell>
                </TableRow>
              ) : (
                impostosAPagar.map(imposto => {
                  const alert = getAlertStatus(imposto.dataVencimento);
                  
                  return (
                    <TableRow key={imposto.id} className={alert?.color.includes('red-900') ? 'bg-red-50' : ''}>
                      <TableCell className="font-medium">{imposto.tipo}</TableCell>
                      <TableCell className="text-right font-medium text-amber-600">
                        {formatCurrency(imposto.valor)}
                      </TableCell>
                      <TableCell>{imposto.dataVencimento}</TableCell>
                      <TableCell>
                        {alert ? (
                          <Badge className={alert.color}>{alert.text}</Badge>
                        ) : (
                          <span className="text-slate-400">-</span>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
            <TableFooter>
              <TableRow className="bg-amber-50">
                <TableCell className="font-bold text-slate-700">TOTAL GERAL</TableCell>
                <TableCell className="text-right font-bold text-amber-700 text-lg">
                  {formatCurrency(total)}
                </TableCell>
                <TableCell colSpan={2} />
              </TableRow>
            </TableFooter>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
};
