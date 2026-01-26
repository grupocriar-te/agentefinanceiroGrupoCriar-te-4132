import { ReactNode, useState } from 'react';
import { Link, useLocation } from 'wouter';
import { useApp } from '../lib/context';
import { 
  LayoutDashboard, 
  TrendingUp, 
  Receipt, 
  AlertCircle, 
  CheckCircle2, 
  Wallet, 
  UtensilsCrossed, 
  CalendarClock, 
  FileBarChart2, 
  Settings,
  Menu,
  X
} from 'lucide-react';

interface LayoutProps {
  children: ReactNode;
}

const menuItems = [
  { path: '/', label: 'Dashboard', icon: LayoutDashboard },
  { path: '/entradas', label: 'Entrada/Vendas', icon: TrendingUp },
  { path: '/impostos', label: 'Pagamento de Impostos e Tributos', icon: Receipt },
  { path: '/impostos-a-pagar', label: 'Impostos a Pagar', icon: AlertCircle },
  { path: '/impostos-pagos', label: 'Impostos Pagos', icon: CheckCircle2 },
  { path: '/despesas', label: 'Despesas Gerais', icon: Wallet },
  { path: '/cardapio', label: 'Cardápio', icon: UtensilsCrossed },
  { path: '/parcelamentos', label: 'Parcelamento de Impostos', icon: CalendarClock },
  { path: '/relatorios', label: 'Relatórios', icon: FileBarChart2 },
  { path: '/configuracoes', label: 'Configurações', icon: Settings },
];

const formatTodayDate = (): string => {
  const now = new Date();
  return now.toLocaleDateString('pt-BR', {
    weekday: 'long',
    day: '2-digit',
    month: 'long',
    year: 'numeric'
  });
};

export const Layout = ({ children }: LayoutProps) => {
  const [location] = useLocation();
  const { data } = useApp();
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="min-h-screen bg-slate-50 font-sans">
      {/* Header */}
      <header className="fixed top-0 left-0 right-0 h-16 bg-gradient-to-r from-emerald-700 to-teal-600 text-white shadow-lg z-50">
        <div className="flex items-center justify-between h-full px-4 lg:px-6">
          <div className="flex items-center gap-4">
            <button 
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="lg:hidden p-2 hover:bg-white/10 rounded-lg transition-colors"
            >
              {sidebarOpen ? <X size={24} /> : <Menu size={24} />}
            </button>
            <h1 className="text-xl lg:text-2xl font-bold tracking-tight">
              {data.configuracoes.nomeEmpresa}
            </h1>
          </div>
          <div className="text-sm lg:text-base text-emerald-100 capitalize">
            {formatTodayDate()}
          </div>
        </div>
      </header>

      {/* Sidebar */}
      <aside className={`
        fixed top-16 left-0 h-[calc(100vh-4rem)] w-72 bg-white shadow-xl z-40
        transform transition-transform duration-300 ease-in-out
        lg:translate-x-0
        ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}
      `}>
        <nav className="h-full overflow-y-auto py-4">
          <ul className="space-y-1 px-3">
            {menuItems.map((item) => {
              const isActive = location === item.path;
              const Icon = item.icon;
              return (
                <li key={item.path}>
                  <Link
                    href={item.path}
                    onClick={() => setSidebarOpen(false)}
                    className={`
                      flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium
                      transition-all duration-200
                      ${isActive 
                        ? 'bg-emerald-600 text-white shadow-md shadow-emerald-200' 
                        : 'text-slate-600 hover:bg-emerald-50 hover:text-emerald-700'
                      }
                    `}
                  >
                    <Icon size={20} className={isActive ? 'text-white' : 'text-slate-400'} />
                    <span>{item.label}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      </aside>

      {/* Overlay for mobile */}
      {sidebarOpen && (
        <div 
          className="fixed inset-0 bg-black/30 z-30 lg:hidden"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Main Content */}
      <main className="pt-16 lg:pl-72 min-h-screen">
        <div className="p-4 lg:p-8">
          {children}
        </div>
      </main>
    </div>
  );
};
