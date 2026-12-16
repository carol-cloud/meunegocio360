// "View" da API (RNF-BE-02): escolhe campo a campo o que sai na resposta. Nunca devolve
// empresa_id; valores seguem como string (RNF-033) e datas de negócio como AAAA-MM-DD.

const instante = (data) => (data ? data.toISOString() : null);
const autor = (usuario) => (usuario ? { id: usuario.id, nome: usuario.nome } : null);
const toCliente = ({ id, nome, documento }) => ({ id, nome, documento });

// Linha da listagem: sem itens, contas nem histórico.
export function toVendaResumoResponse(venda) {
  return {
    id: venda.id,
    numero: venda.numero,
    status: venda.status,
    cliente: toCliente(venda.cliente),
    dataVenda: venda.dataVenda,
    total: venda.total,
    criadoEm: instante(venda.criadoEm),
    atualizadoEm: instante(venda.atualizadoEm),
    versao: venda.versao,
  };
}

export function toVendaResponse(venda) {
  return {
    id: venda.id,
    numero: venda.numero,
    status: venda.status,
    cliente: toCliente(venda.cliente),
    dataVenda: venda.dataVenda,
    observacao: venda.observacao,
    itens: venda.itens.map((item) => ({
      id: item.id,
      itemCatalogoId: item.itemCatalogoId,
      codigo: item.codigo,
      nome: item.nome,
      tipo: item.tipo,
      unidade: item.unidade,
      quantidade: item.quantidade,
      precoUnitario: item.precoUnitario,
      total: item.total,
    })),
    total: venda.total,
    confirmadaEm: instante(venda.confirmadaEm),
    confirmadaPor: autor(venda.confirmadaPor),
    canceladaEm: instante(venda.canceladaEm),
    canceladaPor: autor(venda.canceladaPor),
    motivoCancelamento: venda.motivoCancelamento,
    // Apenas o resumo: nunca dados de pagamento, mesmo que a porta devolva mais campos.
    contasReceber: venda.contasReceber.map((conta) => ({
      id: conta.id,
      parcela: conta.parcela,
      totalParcelas: conta.totalParcelas,
      valor: conta.valor,
      vencimento: conta.vencimento,
    })),
    historico: venda.historico.map((registro) => ({
      acao: registro.acao,
      usuario: registro.usuario,
      ocorridoEm: instante(registro.ocorridoEm),
      detalhe: registro.detalhe,
    })),
    criadoEm: instante(venda.criadoEm),
    atualizadoEm: instante(venda.atualizadoEm),
    versao: venda.versao,
  };
}
