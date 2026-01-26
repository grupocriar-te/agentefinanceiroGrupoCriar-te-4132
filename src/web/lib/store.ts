// Tipos para o sistema financeiro
export interface Configuracoes {
  nomeEmpresa: string;
}

export interface Conta {
  id: string;
  nome: string;
  saldoInicial: number;
}

export interface Categoria {
  id: string;
  nome: string;
  centroCusto?: string;
}

export interface Entrada {
  id: string;
  valor: number;
  data: string; // dd/mm/aaaa
  tipoEntrada: string;
  observacao?: string;
}

export interface Despesa {
  id: string;
  tipo: string;
  categoriaId: string;
  data: string; // dd/mm/aaaa
  valor: number;
  status: 'A pagar' | 'Pago';
  tipoPessoa: 'PF' | 'PJ';
}

export interface Imposto {
  id: string;
  tipo: string;
  valor: number;
  dataVencimento: string; // dd/mm/aaaa
  dataPagamento?: string; // dd/mm/aaaa
  dataApuracao?: string; // dd/mm/aaaa
}

export interface Parcela {
  id: string;
  numero: number;
  valor: number;
  dataVencimento: string; // dd/mm/aaaa
  status: 'Pendente' | 'Paga';
  dataPagamento?: string;
}

export interface Parcelamento {
  id: string;
  tipoImposto: string;
  valorTotal: number;
  numeroParcelas: number;
  valorParcela: number;
  vencimentoProximaParcela: string; // dd/mm/aaaa
  parcelas: Parcela[];
}

export interface Produto {
  id: string;
  nome: string;
  dataEntrada: string; // dd/mm/aaaa
  quantidadeEntrada: number;
  unidade: 'kg' | 'un' | 'L';
  custoUnitario: number;
}

export interface AppData {
  configuracoes: Configuracoes;
  contas: Conta[];
  categorias: Categoria[];
  entradas: Entrada[];
  despesas: Despesa[];
  impostos: Imposto[];
  parcelamentos: Parcelamento[];
  produtos: Produto[];
}

const STORAGE_KEY = 'app-financeiro-data';

const defaultData: AppData = {
  configuracoes: {
    nomeEmpresa: 'Minha Empresa'
  },
  contas: [],
  categorias: [
    { id: '1', nome: 'Aluguel' },
    { id: '2', nome: 'Água' },
    { id: '3', nome: 'Luz' },
    { id: '4', nome: 'Internet' },
    { id: '5', nome: 'Folha de Pagamento' },
    { id: '6', nome: 'Outros' }
  ],
  entradas: [],
  despesas: [],
  impostos: [],
  parcelamentos: [],
  produtos: []
};

export const loadData = (): AppData => {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      return { ...defaultData, ...JSON.parse(stored) };
    }
  } catch (e) {
    console.error('Erro ao carregar dados:', e);
  }
  return defaultData;
};

export const saveData = (data: AppData): void => {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch (e) {
    console.error('Erro ao salvar dados:', e);
  }
};

export const generateId = (): string => {
  return Date.now().toString(36) + Math.random().toString(36).substr(2);
};

// Funções de formatação
export const formatCurrency = (value: number): string => {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL'
  }).format(value);
};

export const formatDate = (date: Date): string => {
  const day = date.getDate().toString().padStart(2, '0');
  const month = (date.getMonth() + 1).toString().padStart(2, '0');
  const year = date.getFullYear();
  return `${day}/${month}/${year}`;
};

export const parseDate = (dateStr: string): Date | null => {
  const parts = dateStr.split('/');
  if (parts.length !== 3) return null;
  const day = parseInt(parts[0], 10);
  const month = parseInt(parts[1], 10) - 1;
  const year = parseInt(parts[2], 10);
  const date = new Date(year, month, day);
  
  // Validar se a data é válida
  if (date.getDate() !== day || date.getMonth() !== month || date.getFullYear() !== year) {
    return null;
  }
  return date;
};

export const isValidDate = (dateStr: string): boolean => {
  return parseDate(dateStr) !== null;
};

export const getTodayFormatted = (): string => {
  return formatDate(new Date());
};

export const getCurrentMonthYear = (): { month: number; year: number } => {
  const now = new Date();
  return { month: now.getMonth() + 1, year: now.getFullYear() };
};

export const getDateMonthYear = (dateStr: string): { month: number; year: number } | null => {
  const date = parseDate(dateStr);
  if (!date) return null;
  return { month: date.getMonth() + 1, year: date.getFullYear() };
};

// Funções para cálculo de alertas de vencimento
export const getDaysUntilDue = (vencimentoStr: string): number => {
  const vencimento = parseDate(vencimentoStr);
  if (!vencimento) return Infinity;
  
  const hoje = new Date();
  hoje.setHours(0, 0, 0, 0);
  vencimento.setHours(0, 0, 0, 0);
  
  const diffTime = vencimento.getTime() - hoje.getTime();
  return Math.ceil(diffTime / (1000 * 60 * 60 * 24));
};

export const getAlertStatus = (vencimentoStr: string): { text: string; color: string } | null => {
  const days = getDaysUntilDue(vencimentoStr);
  
  if (days < 0) {
    return { text: 'ATRASADO', color: 'bg-red-900 text-white' };
  }
  if (days === 0) {
    return { text: 'VENCE HOJE', color: 'bg-red-600 text-white' };
  }
  if (days <= 2) {
    return { text: `Vence em ${days} dia${days > 1 ? 's' : ''}`, color: 'bg-orange-500 text-white' };
  }
  if (days <= 5) {
    return { text: `Vence em ${days} dias`, color: 'bg-yellow-500 text-black' };
  }
  return null;
};

// Máscara de moeda
export const parseCurrency = (value: string): number => {
  const cleaned = value.replace(/[^\d,.-]/g, '').replace(',', '.');
  return parseFloat(cleaned) || 0;
};

export const maskCurrency = (value: string): string => {
  const num = value.replace(/\D/g, '');
  const formatted = (parseInt(num || '0', 10) / 100).toLocaleString('pt-BR', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
  return `R$ ${formatted}`;
};

// Máscara de data
export const maskDate = (value: string): string => {
  const num = value.replace(/\D/g, '');
  if (num.length <= 2) return num;
  if (num.length <= 4) return `${num.slice(0, 2)}/${num.slice(2)}`;
  return `${num.slice(0, 2)}/${num.slice(2, 4)}/${num.slice(4, 8)}`;
};

// Exportar CSV
export const exportToCSV = (data: Record<string, string | number>[], filename: string, headers: Record<string, string>): void => {
  const headerKeys = Object.keys(headers);
  const headerRow = headerKeys.map(k => headers[k]).join(';');
  const dataRows = data.map(row => headerKeys.map(k => {
    const val = row[k];
    if (typeof val === 'number') {
      return val.toString().replace('.', ',');
    }
    return val?.toString() || '';
  }).join(';'));
  
  const csv = [headerRow, ...dataRows].join('\n');
  const blob = new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${filename}.csv`;
  link.click();
  URL.revokeObjectURL(url);
};
