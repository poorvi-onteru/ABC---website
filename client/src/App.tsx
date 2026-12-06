import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { Route, Switch } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import Home from "./pages/Home";
import RouteSeo from "@/components/RouteSeo";

function Router() {
  return (
    <Switch>
      <Route path="/" component={Home} />
      <Route path="/services" component={Home} /> <Route path="/privacy-policy" component={Home} />
<Route path="/terms" component={Home} />
<Route path="/refund-policy" component={Home} />
<Route path="/delivery-policy" component={Home} />
<Route path="/cookie-policy" component={Home} />
<Route path="/disclaimer" component={Home} />
<Route path="/lead-data-sourcing" component={Home} />
<Route path="/grievance-officer" component={Home} />
      <Route path="/products" component={Home} />
      <Route path="/ai-tools" component={Home} />
      <Route path="/contact" component={Home} />
      <Route path="/404" component={NotFound} />
      <Route component={NotFound} />
    </Switch>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider defaultTheme="light" switchable>
        <TooltipProvider>
          <Toaster />
          <RouteSeo />
<Router />
          <Router />
        </TooltipProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}
