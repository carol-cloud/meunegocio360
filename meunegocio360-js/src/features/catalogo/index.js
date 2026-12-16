import { lazy } from 'react';

// API pública da feature catálogo (RNF-FE-01). Telas futuras (vendas, compras, estoque) usam o
// ItemCatalogoSelect e nunca recriam a busca; telas de estoque passam tipo="PRODUTO".
export { default as ItemCatalogoSelect } from './components/ItemCatalogoSelect.jsx';
export { default as TipoBadge } from './components/TipoBadge.jsx';
export { useBuscaItens } from './hooks/useBuscaItens.js';

// Páginas carregadas sob demanda (RNF-FE-05).
export const CatalogoPage = lazy(() => import('./pages/CatalogoPage.jsx'));
export const ItemFormPage = lazy(() => import('./pages/ItemFormPage.jsx'));
export const CategoriasPage = lazy(() => import('./pages/CategoriasPage.jsx'));
export const ItemSelectDemoPage = lazy(() => import('./pages/ItemSelectDemoPage.jsx'));
