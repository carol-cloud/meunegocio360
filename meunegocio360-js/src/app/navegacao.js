import { PERFIS, TODOS_OS_PERFIS } from '../shared/lib/perfis.js';

// Configuração central do menu (RF-FE-006, "Menu por perfil"; RNF-FE-16), na ordem de exibição.
// Cada RF de módulo acrescenta o seu item aqui quando for entregue (Fornecedores: RF-FE-004;
// Catálogo: RF-FE-005; Vendas: RF-FE-007).
export const ITENS_MENU = Object.freeze([
  { rotulo: 'Início', para: '/', perfis: TODOS_OS_PERFIS, exato: true },
  { rotulo: 'Clientes', para: '/clientes', perfis: [PERFIS.ADMIN, PERFIS.OPERADOR_COMERCIAL] },
  {
    rotulo: 'Fornecedores',
    para: '/fornecedores',
    perfis: [PERFIS.ADMIN, PERFIS.OPERADOR_FINANCEIRO],
  },
  { rotulo: 'Catálogo', para: '/catalogo', perfis: [PERFIS.ADMIN, PERFIS.OPERADOR_COMERCIAL] },
  { rotulo: 'Vendas', para: '/vendas', perfis: [PERFIS.ADMIN, PERFIS.OPERADOR_COMERCIAL] },
  { rotulo: 'Empresa', para: '/empresa', perfis: TODOS_OS_PERFIS },
]);

// Único item sem empresa ativa, e só para o ADMIN (RF-FE-006; RF-FE-002, guardas).
export const ITEM_CADASTRAR_EMPRESA = Object.freeze({
  rotulo: 'Cadastrar empresa',
  para: '/empresa/cadastro',
  perfis: [PERFIS.ADMIN],
});

// Itens visíveis para o perfil conforme o estado da empresa. Enquanto a empresa carrega ou
// falha, nada é exibido: sem "flash" de itens e sem links que levem a redirecionamento.
export function itensDoMenu(perfil, statusEmpresa) {
  if (statusEmpresa === 'ativa') return ITENS_MENU.filter((item) => item.perfis.includes(perfil));
  if (statusEmpresa === 'ausente') {
    return ITEM_CADASTRAR_EMPRESA.perfis.includes(perfil) ? [ITEM_CADASTRAR_EMPRESA] : [];
  }
  return [];
}
