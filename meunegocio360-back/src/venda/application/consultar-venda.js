// Caso de uso: GET /vendas/{id}. Venda de outra empresa responde 404 (RN-01).
export function makeConsultarVendaUseCase({ transacao, montarVenda, obterEmpresaAtiva }) {
  return async function consultarVenda(id) {
    return transacao(async (trx) => {
      const { id: empresaId } = await obterEmpresaAtiva(trx);
      return montarVenda({ empresaId, id, trx });
    });
  };
}
