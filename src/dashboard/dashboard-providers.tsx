'use client';

// Wraps a ported dashboard screen: query cache, toasts and the dashboard theme (dark).
import { useState, type ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'sonner';
import './dashboard-theme.css';

export default function DashboardProviders({ children }: { children: ReactNode }) {
  const [client] = useState(
    () =>
      new QueryClient({
        defaultOptions: { queries: { staleTime: 60_000, refetchOnWindowFocus: false, retry: 1 } },
      }),
  );
  return (
    <QueryClientProvider client={client}>
      {/* Full-width dark background; the content lines up with the site's header and sections (same 1400px frame as Nav). */}
      <div className="dash-theme dark min-h-[calc(100vh-80px)] py-5">
        <div className="mx-auto w-full max-w-[1400px] px-6">{children}</div>
      </div>
      <Toaster position="top-right" />
    </QueryClientProvider>
  );
}
