import type { Metadata } from 'next';
import '@fontsource-variable/dm-sans';
import { Navbar, Footer } from '@/components/shared';
import { ToastContainer } from '@/components/ui';
import { OrdersSessionBoundary } from '@/components/shared/orders-session-boundary';
import './globals.css';

export const metadata: Metadata = {
  title: 'Allin1 - Marketplace Integral & Servicios en Tiempo Real',
  description:
    'Ecosistema centralizado de conexión de oferta y demanda en tiempo real con pagos protegidos y verificación de identidad.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es" className="h-full antialiased">
      <body className="min-h-full flex flex-col font-sans bg-surface-base text-content-main">
        <OrdersSessionBoundary />
        <Navbar />
        <main className="flex-1 flex flex-col">{children}</main>
        <Footer />
        <ToastContainer />
      </body>
    </html>
  );
}
