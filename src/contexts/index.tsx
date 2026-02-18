import { AppProvider } from '@/contexts/app-context';

interface ContextProviderProps {
  children: React.ReactNode;
}

export default function ContextProvider({ children }: ContextProviderProps) {
  return <AppProvider>{children}</AppProvider>;
}