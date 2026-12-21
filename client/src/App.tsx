import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { useState } from "react";
import { Route, Switch } from "wouter";
import { SiteLoader } from "./components/SiteLoader";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import Home from "./pages/Home";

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

/** Plays the intro loader on every load, then mounts the site underneath as the loader fades out. */
function LoaderGate({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [gone, setGone] = useState(false);
  return (
    <>
      {ready && children}
      {!gone && <SiteLoader onReveal={() => setReady(true)} onDone={() => setGone(true)} />}
    </>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider defaultTheme="light" switchable>
        <TooltipProvider>
          <Toaster />
          <LoaderGate>
            <Router />
          </LoaderGate>
        </TooltipProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}
