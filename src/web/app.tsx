import { Route, Switch } from "wouter";
import { Provider } from "./components/provider";
import { AppProvider } from "./lib/context";
import { Layout } from "./components/Layout";
import { Dashboard } from "./pages/Dashboard";
import { Entradas } from "./pages/Entradas";
import { Impostos } from "./pages/Impostos";
import { ImpostosAPagar } from "./pages/ImpostosAPagar";
import { ImpostosPagos } from "./pages/ImpostosPagos";
import { Despesas } from "./pages/Despesas";
import { Cardapio } from "./pages/Cardapio";
import { Parcelamentos } from "./pages/Parcelamentos";
import { Relatorios } from "./pages/Relatorios";
import { Configuracoes } from "./pages/Configuracoes";
import { ForgotPassword } from "./pages/ForgotPassword";
import { ResetPassword } from "./pages/ResetPassword";
import { SetupAdmin } from "./pages/SetupAdmin";
import { AdminUsuarios } from "./pages/AdminUsuarios";
import { Login } from "./pages/Login";

// Wrapper for pages that don't need the main layout
const AuthPage = ({ children }: { children: React.ReactNode }) => <>{children}</>;

function App() {
	return (
		<Provider>
			<AppProvider>
				<Switch>
					{/* Auth pages without layout */}
					<Route path="/login">
						<AuthPage>
							<Login />
						</AuthPage>
					</Route>
					<Route path="/forgot-password">
						<AuthPage>
							<ForgotPassword />
						</AuthPage>
					</Route>
					<Route path="/reset-password">
						<AuthPage>
							<ResetPassword />
						</AuthPage>
					</Route>
					<Route path="/setup-admin">
						<AuthPage>
							<SetupAdmin />
						</AuthPage>
					</Route>
					
					{/* Main app with layout */}
					<Route>
						<Layout>
							<Switch>
								<Route path="/" component={Dashboard} />
								<Route path="/entradas" component={Entradas} />
								<Route path="/impostos" component={Impostos} />
								<Route path="/impostos-a-pagar" component={ImpostosAPagar} />
								<Route path="/impostos-pagos" component={ImpostosPagos} />
								<Route path="/despesas" component={Despesas} />
								<Route path="/cardapio" component={Cardapio} />
								<Route path="/parcelamentos" component={Parcelamentos} />
								<Route path="/relatorios" component={Relatorios} />
								<Route path="/configuracoes" component={Configuracoes} />
								<Route path="/admin/usuarios" component={AdminUsuarios} />
							</Switch>
						</Layout>
					</Route>
				</Switch>
			</AppProvider>
		</Provider>
	);
}

export default App;
