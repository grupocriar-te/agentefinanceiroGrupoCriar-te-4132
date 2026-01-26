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

function App() {
	return (
		<Provider>
			<AppProvider>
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
					</Switch>
				</Layout>
			</AppProvider>
		</Provider>
	);
}

export default App;
