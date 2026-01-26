import { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import { AppData, loadData, saveData, Entrada, Despesa, Imposto, Parcelamento, Conta, Categoria, Produto, generateId } from './store';

interface AppContextType {
  data: AppData;
  setNomeEmpresa: (nome: string) => void;
  // Entradas
  addEntrada: (entrada: Omit<Entrada, 'id'>) => void;
  updateEntrada: (id: string, entrada: Partial<Entrada>) => void;
  deleteEntrada: (id: string) => void;
  // Despesas
  addDespesa: (despesa: Omit<Despesa, 'id'>) => void;
  updateDespesa: (id: string, despesa: Partial<Despesa>) => void;
  deleteDespesa: (id: string) => void;
  // Impostos
  addImposto: (imposto: Omit<Imposto, 'id'>) => void;
  updateImposto: (id: string, imposto: Partial<Imposto>) => void;
  deleteImposto: (id: string) => void;
  // Parcelamentos
  addParcelamento: (parcelamento: Omit<Parcelamento, 'id'>) => void;
  updateParcelamento: (id: string, parcelamento: Partial<Parcelamento>) => void;
  deleteParcelamento: (id: string) => void;
  // Contas
  addConta: (conta: Omit<Conta, 'id'>) => void;
  updateConta: (id: string, conta: Partial<Conta>) => void;
  deleteConta: (id: string) => void;
  // Categorias
  addCategoria: (categoria: Omit<Categoria, 'id'>) => void;
  updateCategoria: (id: string, categoria: Partial<Categoria>) => void;
  deleteCategoria: (id: string) => void;
  // Produtos (Cardápio)
  addProduto: (produto: Omit<Produto, 'id'>) => void;
  updateProduto: (id: string, produto: Partial<Produto>) => void;
  deleteProduto: (id: string) => void;
}

const AppContext = createContext<AppContextType | null>(null);

export const AppProvider = ({ children }: { children: ReactNode }) => {
  const [data, setData] = useState<AppData>(loadData);

  useEffect(() => {
    saveData(data);
  }, [data]);

  const setNomeEmpresa = useCallback((nome: string) => {
    setData(prev => ({
      ...prev,
      configuracoes: { ...prev.configuracoes, nomeEmpresa: nome }
    }));
  }, []);

  // Entradas
  const addEntrada = useCallback((entrada: Omit<Entrada, 'id'>) => {
    setData(prev => ({
      ...prev,
      entradas: [...prev.entradas, { ...entrada, id: generateId() }]
    }));
  }, []);

  const updateEntrada = useCallback((id: string, entrada: Partial<Entrada>) => {
    setData(prev => ({
      ...prev,
      entradas: prev.entradas.map(e => e.id === id ? { ...e, ...entrada } : e)
    }));
  }, []);

  const deleteEntrada = useCallback((id: string) => {
    setData(prev => ({
      ...prev,
      entradas: prev.entradas.filter(e => e.id !== id)
    }));
  }, []);

  // Despesas
  const addDespesa = useCallback((despesa: Omit<Despesa, 'id'>) => {
    setData(prev => ({
      ...prev,
      despesas: [...prev.despesas, { ...despesa, id: generateId() }]
    }));
  }, []);

  const updateDespesa = useCallback((id: string, despesa: Partial<Despesa>) => {
    setData(prev => ({
      ...prev,
      despesas: prev.despesas.map(d => d.id === id ? { ...d, ...despesa } : d)
    }));
  }, []);

  const deleteDespesa = useCallback((id: string) => {
    setData(prev => ({
      ...prev,
      despesas: prev.despesas.filter(d => d.id !== id)
    }));
  }, []);

  // Impostos
  const addImposto = useCallback((imposto: Omit<Imposto, 'id'>) => {
    setData(prev => ({
      ...prev,
      impostos: [...prev.impostos, { ...imposto, id: generateId() }]
    }));
  }, []);

  const updateImposto = useCallback((id: string, imposto: Partial<Imposto>) => {
    setData(prev => ({
      ...prev,
      impostos: prev.impostos.map(i => i.id === id ? { ...i, ...imposto } : i)
    }));
  }, []);

  const deleteImposto = useCallback((id: string) => {
    setData(prev => ({
      ...prev,
      impostos: prev.impostos.filter(i => i.id !== id)
    }));
  }, []);

  // Parcelamentos
  const addParcelamento = useCallback((parcelamento: Omit<Parcelamento, 'id'>) => {
    setData(prev => ({
      ...prev,
      parcelamentos: [...prev.parcelamentos, { ...parcelamento, id: generateId() }]
    }));
  }, []);

  const updateParcelamento = useCallback((id: string, parcelamento: Partial<Parcelamento>) => {
    setData(prev => ({
      ...prev,
      parcelamentos: prev.parcelamentos.map(p => p.id === id ? { ...p, ...parcelamento } : p)
    }));
  }, []);

  const deleteParcelamento = useCallback((id: string) => {
    setData(prev => ({
      ...prev,
      parcelamentos: prev.parcelamentos.filter(p => p.id !== id)
    }));
  }, []);

  // Contas
  const addConta = useCallback((conta: Omit<Conta, 'id'>) => {
    setData(prev => ({
      ...prev,
      contas: [...prev.contas, { ...conta, id: generateId() }]
    }));
  }, []);

  const updateConta = useCallback((id: string, conta: Partial<Conta>) => {
    setData(prev => ({
      ...prev,
      contas: prev.contas.map(c => c.id === id ? { ...c, ...conta } : c)
    }));
  }, []);

  const deleteConta = useCallback((id: string) => {
    setData(prev => ({
      ...prev,
      contas: prev.contas.filter(c => c.id !== id)
    }));
  }, []);

  // Categorias
  const addCategoria = useCallback((categoria: Omit<Categoria, 'id'>) => {
    setData(prev => ({
      ...prev,
      categorias: [...prev.categorias, { ...categoria, id: generateId() }]
    }));
  }, []);

  const updateCategoria = useCallback((id: string, categoria: Partial<Categoria>) => {
    setData(prev => ({
      ...prev,
      categorias: prev.categorias.map(c => c.id === id ? { ...c, ...categoria } : c)
    }));
  }, []);

  const deleteCategoria = useCallback((id: string) => {
    setData(prev => ({
      ...prev,
      categorias: prev.categorias.filter(c => c.id !== id)
    }));
  }, []);

  // Produtos
  const addProduto = useCallback((produto: Omit<Produto, 'id'>) => {
    setData(prev => ({
      ...prev,
      produtos: [...prev.produtos, { ...produto, id: generateId() }]
    }));
  }, []);

  const updateProduto = useCallback((id: string, produto: Partial<Produto>) => {
    setData(prev => ({
      ...prev,
      produtos: prev.produtos.map(p => p.id === id ? { ...p, ...produto } : p)
    }));
  }, []);

  const deleteProduto = useCallback((id: string) => {
    setData(prev => ({
      ...prev,
      produtos: prev.produtos.filter(p => p.id !== id)
    }));
  }, []);

  return (
    <AppContext.Provider value={{
      data,
      setNomeEmpresa,
      addEntrada, updateEntrada, deleteEntrada,
      addDespesa, updateDespesa, deleteDespesa,
      addImposto, updateImposto, deleteImposto,
      addParcelamento, updateParcelamento, deleteParcelamento,
      addConta, updateConta, deleteConta,
      addCategoria, updateCategoria, deleteCategoria,
      addProduto, updateProduto, deleteProduto,
    }}>
      {children}
    </AppContext.Provider>
  );
};

export const useApp = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within AppProvider');
  }
  return context;
};
