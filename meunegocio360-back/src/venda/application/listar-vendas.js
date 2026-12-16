import { montarPagina } from '../../shared/validation/paginacao.js';

const NUMERO_MAXIMO = 2147483647; // limite do INTEGER do PostgreSQL

// RN-14: só dígitos, e dentro do INTEGER, também é procurado como número da venda.
function numeroDaBusca(q) {
  if (!/^\d+$/.test(q)) return null;
  const numero = Number(q);
  return numero <= NUMERO_MAXIMO ? numero : null;
}

// Caso de uso: GET /vendas (RN-14, RNF-054). Filtros combinados no banco; os dados dos clientes da
// página vêm em uma única consulta.
export function makeListarVendasUseCase({
  transacao,
  vendaRepository,
  consultaClientes,
  obterEmpresaAtiva,
}) {
  return async function listarVendas({ q, ...filtros }) {
    return transacao(async (trx) => {
      const { id: empresaId } = await obterEmpresaAtiva(trx);
      const busca = q && {
        numero: numeroDaBusca(q),
        clienteIds: await consultaClientes.buscarIdsPorNome({ empresaId, q, trx }),
      };
      const { vendas, total } = await vendaRepository.listar(empresaId, { ...filtros, busca }, trx);
      const clientes = await consultaClientes.buscarResumos({
        empresaId,
        ids: [...new Set(vendas.map((venda) => venda.clienteId))],
        trx,
      });
      const porId = new Map(clientes.map((cliente) => [cliente.id, cliente]));
      return montarPagina({
        conteudo: vendas.map((venda) => ({ ...venda, cliente: porId.get(venda.clienteId) })),
        page: filtros.page,
        size: filtros.size,
        totalElements: total,
      });
    });
  };
}
