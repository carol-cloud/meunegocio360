import { lazy, Suspense } from 'react';
import { Route, Routes } from 'react-router';
import {
  HomePage,
  LoginPage,
  PublicOnly,
  RequireAuth,
  RequireRole,
} from '../features/auth/index.js';
import {
  CatalogoPage,
  CategoriasPage,
  ItemFormPage,
  ItemSelectDemoPage,
} from '../features/catalogo/index.js';
import {
  ClienteFormPage,
  ClienteSelectDemoPage,
  ClientesPage,
} from '../features/clientes/index.js';
import {
  FornecedorFormPage,
  FornecedorSelectDemoPage,
  FornecedoresPage,
} from '../features/fornecedores/index.js';
import { CadastroEmpresaPage, EmpresaPage, RequireEmpresa } from '../features/empresa/index.js';
import { VendaPage, VendasPage } from '../features/vendas/index.js';
import { PERFIS } from '../shared/lib/perfis.js';
import PageLoader from '../shared/ui/PageLoader.jsx';
const AppLayout = lazy(() => import('./AppLayout.jsx'));
const NotFoundPage = lazy(() => import('../shared/ui/NotFoundPage.jsx'));

// Perfis com acesso aos clientes (RF-FE-003; matriz do RF-BE-003).
const PERFIS_CLIENTES = [PERFIS.ADMIN, PERFIS.OPERADOR_COMERCIAL];
// Perfis com acesso aos fornecedores (RF-FE-004; matriz invertida do RF-BE-004).
const PERFIS_FORNECEDORES = [PERFIS.ADMIN, PERFIS.OPERADOR_FINANCEIRO];
// Perfis com acesso ao catálogo (RF-FE-005; matriz do RF-BE-005).
const PERFIS_CATALOGO = [PERFIS.ADMIN, PERFIS.OPERADOR_COMERCIAL];
// Perfis com acesso às vendas (RF-FE-007; matriz do RF-BE-007).
const PERFIS_VENDAS = [PERFIS.ADMIN, PERFIS.OPERADOR_COMERCIAL];

// Rotas protegidas dentro do AppLayout (RF-FE-002), carregado sob demanda (RNF-FE-05). RequireAuth garante a sessão,
// RequireRole o perfil e RequireEmpresa a empresa ativa (apenas UX; o backend autoriza).
export default function AppRoutes() {
  return (
    <Suspense fallback={<PageLoader />}>
      <Routes>
        <Route
          path="/login"
          element={
            <PublicOnly>
              <LoginPage />
            </PublicOnly>
          }
        />
        <Route
          element={
            <RequireAuth>
              <AppLayout />
            </RequireAuth>
          }
        >
          <Route element={<RequireRole perfis={[PERFIS.ADMIN]} />}>
            <Route path="/empresa/cadastro" element={<CadastroEmpresaPage />} />
          </Route>
          <Route element={<RequireEmpresa />}>
            <Route path="/" element={<HomePage />} />
            <Route path="/empresa" element={<EmpresaPage />} />
            <Route element={<RequireRole perfis={PERFIS_CLIENTES} />}>
              <Route path="/clientes" element={<ClientesPage />} />
              <Route path="/clientes/novo" element={<ClienteFormPage />} />
              <Route path="/clientes/:id" element={<ClienteFormPage />} />
              {/* Rota de apoio do seletor: só existe em desenvolvimento (RF-FE-003). */}
              {import.meta.env.DEV && (
                <Route path="/dev/cliente-select" element={<ClienteSelectDemoPage />} />
              )}
            </Route>
            <Route element={<RequireRole perfis={PERFIS_FORNECEDORES} />}>
              <Route path="/fornecedores" element={<FornecedoresPage />} />
              <Route path="/fornecedores/novo" element={<FornecedorFormPage />} />
              <Route path="/fornecedores/:id" element={<FornecedorFormPage />} />
              {/* Rota de apoio do seletor: só existe em desenvolvimento (RF-FE-004). */}
              {import.meta.env.DEV && (
                <Route path="/dev/fornecedor-select" element={<FornecedorSelectDemoPage />} />
              )}
            </Route>
            <Route element={<RequireRole perfis={PERFIS_CATALOGO} />}>
              <Route path="/catalogo" element={<CatalogoPage />} />
              <Route path="/catalogo/novo" element={<ItemFormPage />} />
              <Route path="/catalogo/categorias" element={<CategoriasPage />} />
              <Route path="/catalogo/:id" element={<ItemFormPage />} />
              {/* Rota de apoio do seletor: só existe em desenvolvimento (RF-FE-005). */}
              {import.meta.env.DEV && (
                <Route path="/dev/item-select" element={<ItemSelectDemoPage />} />
              )}
            </Route>
            <Route element={<RequireRole perfis={PERFIS_VENDAS} />}>
              <Route path="/vendas" element={<VendasPage />} />
              <Route path="/vendas/nova" element={<VendaPage />} />
              <Route path="/vendas/:id" element={<VendaPage />} />
            </Route>
          </Route>
          {/* 404 dentro do layout, com menu e rodapé, fora da guarda de empresa (RF-FE-006). */}
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </Suspense>
  );
}
