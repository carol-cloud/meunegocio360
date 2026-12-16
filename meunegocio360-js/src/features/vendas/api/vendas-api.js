import { request } from '../../../shared/lib/http.js';

const caminho = (id) => `/vendas/${encodeURIComponent(id)}`;

// Contrato do RF-BE-007 (caminhos relativos a VITE_API_BASE_URL). empresa_id, número e totais
// nunca são enviados.
export const vendasApi = {
  // q, status, clienteId, de, ate, page (a partir de 0) e size; vazios não vão à API.
  listar: (filtros, { signal } = {}) => {
    const params = new URLSearchParams();
    for (const [chave, valor] of Object.entries(filtros)) {
      if (valor !== '' && valor !== null && valor !== undefined) params.set(chave, valor);
    }
    return request(`/vendas?${params}`, { auth: true, signal });
  },
  obter: (id, { signal } = {}) => request(caminho(id), { auth: true, signal }),
  criar: (dados) => request('/vendas', { method: 'POST', body: dados, auth: true }),
  editar: (id, dados) => request(caminho(id), { method: 'PUT', body: dados, auth: true }),
  excluir: (id) => request(caminho(id), { method: 'DELETE', auth: true }),
  confirmar: (id, { versao, parcelas, primeiroVencimento }) =>
    request(`${caminho(id)}/confirmacao`, {
      method: 'POST',
      body: { versao, parcelas, primeiroVencimento },
      auth: true,
    }),
  cancelar: (id, { versao, motivo }) =>
    request(`${caminho(id)}/cancelamento`, {
      method: 'POST',
      body: { versao, motivo },
      auth: true,
    }),
};
