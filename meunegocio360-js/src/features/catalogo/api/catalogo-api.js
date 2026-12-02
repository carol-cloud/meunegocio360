import { request } from '../../../shared/lib/http.js';

const caminhoItem = (id) => `/itens-catalogo/${encodeURIComponent(id)}`;
const caminhoCategoria = (id) => `/categorias/${encodeURIComponent(id)}`;

// Monta a query string sem parâmetros vazios (filtro "Todos"/"Sem filtro" não vai à API).
function query(params) {
  const busca = new URLSearchParams();
  for (const [chave, valor] of Object.entries(params)) {
    if (valor !== '' && valor !== null && valor !== undefined) busca.set(chave, valor);
  }
  return busca;
}

// Contrato do RF-BE-005 (caminhos relativos a VITE_API_BASE_URL). empresa_id e estoque mínimo
// nunca são enviados.
export const catalogoApi = {
  itens: {
    // q, tipo (PRODUTO | SERVICO), categoriaId, situacao, page e size; signal cancela buscas antigas.
    listar: ({ q, tipo, categoriaId, situacao, page, size }, { signal } = {}) =>
      request(`/itens-catalogo?${query({ q, tipo, categoriaId, situacao, page, size })}`, {
        auth: true,
        signal,
      }),
    obter: (id, { signal } = {}) => request(caminhoItem(id), { auth: true, signal }),
    cadastrar: (dados) => request('/itens-catalogo', { method: 'POST', body: dados, auth: true }),
    editar: (id, dados) => request(caminhoItem(id), { method: 'PUT', body: dados, auth: true }),
    alterarSituacao: (id, { ativo, versao }) =>
      request(`${caminhoItem(id)}/situacao`, {
        method: 'PATCH',
        body: { ativo, versao },
        auth: true,
      }),
    excluir: (id) => request(caminhoItem(id), { method: 'DELETE', auth: true }),
  },
  categorias: {
    listar: ({ q, situacao, page, size }, { signal } = {}) =>
      request(`/categorias?${query({ q, situacao, page, size, sort: 'nome' })}`, {
        auth: true,
        signal,
      }),
    cadastrar: ({ nome }) => request('/categorias', { method: 'POST', body: { nome }, auth: true }),
    renomear: (id, { nome, versao }) =>
      request(caminhoCategoria(id), { method: 'PUT', body: { nome, versao }, auth: true }),
    alterarSituacao: (id, { ativo, versao }) =>
      request(`${caminhoCategoria(id)}/situacao`, {
        method: 'PATCH',
        body: { ativo, versao },
        auth: true,
      }),
    excluir: (id) => request(caminhoCategoria(id), { method: 'DELETE', auth: true }),
  },
};
