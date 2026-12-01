import { lazy } from 'react';

// API pública da feature fornecedores (RNF-FE-01). Telas futuras (compras, contas a pagar) usam o FornecedorSelect
// e nunca recriam a busca.
export { default as FornecedorSelect } from './components/FornecedorSelect.jsx';
export { useBuscaFornecedores } from './hooks/useBuscaFornecedores.js';

// Páginas carregadas sob demanda (RNF-FE-05).
export const FornecedoresPage = lazy(() => import('./pages/FornecedoresPage.jsx'));
export const FornecedorFormPage = lazy(() => import('./pages/FornecedorFormPage.jsx'));
export const FornecedorSelectDemoPage = lazy(() => import('./pages/FornecedorSelectDemoPage.jsx'));
