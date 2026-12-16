import {
  ACOES_AUDITORIA,
  ENTIDADE_VENDA,
  STATUS_VENDA,
  podeTransicionar,
} from '../domain/regras.js';
import { erroConflitoDeVersao, erroStatusInvalido, erroVendaNaoEncontrada } from './erros.js';

// Caso de uso: POST /vendas/{id}/cancelamento (RN-06, RN-10, RN-12). Preserva a venda, os itens e o
// histórico. Se a porta de contas a receber recusar (conta paga), a transação inteira é desfeita.
export function makeCancelarVendaUseCase({
  transacao,
  vendaRepository,
  auditoria,
  contasReceberDaVenda,
  montarVenda,
  obterEmpresaAtiva,
  clock,
}) {
  return async function cancelarVenda(id, { versao, motivo, usuarioId }) {
    return transacao(async (trx) => {
      const { id: empresaId } = await obterEmpresaAtiva(trx);
      const venda = await vendaRepository.buscarPorId(empresaId, id, { trx });
      if (!venda) throw erroVendaNaoEncontrada();
      if (!podeTransicionar(venda.status, STATUS_VENDA.CANCELADA)) {
        throw erroStatusInvalido(venda.status);
      }

      const agora = clock.now();
      const linhas = await vendaRepository.atualizar(
        empresaId,
        id,
        versao,
        {
          status: STATUS_VENDA.CANCELADA,
          canceladaEm: agora,
          canceladaPor: usuarioId,
          motivoCancelamento: motivo,
        },
        agora,
        trx,
      );
      if (linhas === 0) throw erroConflitoDeVersao();

      await auditoria.registrar(
        {
          empresaId,
          entidade: ENTIDADE_VENDA,
          entidadeId: id,
          acao: ACOES_AUDITORIA.CANCELADA,
          usuarioId,
          detalhe: motivo,
          agora,
        },
        trx,
      );
      for (const { cancelar } of contasReceberDaVenda) {
        await cancelar({ empresaId, vendaId: id, motivo, usuarioId, agora, trx });
      }

      return montarVenda({ empresaId, id, trx });
    });
  };
}
