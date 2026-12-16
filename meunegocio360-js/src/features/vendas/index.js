import { lazy } from 'react';

// API pública da feature vendas (RNF-FE-01). Páginas carregadas sob demanda (RNF-FE-05).
export const VendasPage = lazy(() => import('./pages/VendasPage.jsx'));
export const VendaPage = lazy(() => import('./pages/VendaPage.jsx'));
