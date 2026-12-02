import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ThemeProvider, ThemeToaster } from "./lib/theme";
import { AuthProvider } from "./lib/auth";
import { DataProvider } from "./lib/data";
import App from "./App";
import { LocaleProvider } from "./lib/locale";
import "./index.css";
const client = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 15000,
      gcTime: 300000,
      retry: 1,
      refetchOnWindowFocus: true,
    },
    mutations: { retry: 0 },
  },
});
createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ThemeProvider>
      <QueryClientProvider client={client}>
        <BrowserRouter>
          <LocaleProvider>
            <AuthProvider>
              <DataProvider>
                <App />
                <ThemeToaster />
              </DataProvider>
            </AuthProvider>
          </LocaleProvider>
        </BrowserRouter>
      </QueryClientProvider>
    </ThemeProvider>
  </StrictMode>,
);
