'use client';

import { Toaster } from 'sonner';
import { ReduxProvider } from '@/app/providers/redux-provider';
import { ThemeProvider } from '@/components/ui/atoms/theme-provider';
import ContextProvider from '@/contexts';

interface ProvidersProps {
  children: React.ReactNode;
}

export function Providers({ children }: ProvidersProps) {
  return (
    <ThemeProvider
      attribute='class'
      defaultTheme='dark'
      enableSystem={false}
      disableTransitionOnChange
      storageKey='vetsify-theme'
    >
      <ReduxProvider>
        <ContextProvider>
          <Toaster />
          {children}
        </ContextProvider>
      </ReduxProvider>
    </ThemeProvider>
  );
}