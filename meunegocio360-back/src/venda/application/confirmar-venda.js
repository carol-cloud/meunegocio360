import {
  ACOES_AUDITORIA,
  ENTIDADE_VENDA,
  NUMERACAO_VENDA,
  STATUS_VENDA,
  dividirEmParcelas,
  podeTransicionar,
  totalEhZero,
} from '../domain/regras.js';
import {
  erroConflitoDeVersao,
  erroPrimeiroVencimentoInvalido,
  erroStatusInvalido,
  erroTotalZero,
  erroVendaNaoEncontrada,
  erroVendaSemItens,
} from './erros.js';
import { buscarItensAtivos, garantirClienteAtivo } from './validar-vinculos.js';

// Caso de uso: POST /vendas/{id}/confirmacao (RN-02, RN-06 a RN-09, RN-12). Número, status,
// auditoria e contas a receber são gravados em uma única transação: se algo falhar, nada fica,
// nem o número consumido.
export function makeConfirmarVendaUseCase({
  transacao,
  vendaRepository,
  consultaClientes,
  consultaItens,
  auditoria,
  numeracao,
  contasReceberDaVenda,
  montarVenda,
  obterEmpresaAtiva,
  clock,
}) {
  return async function confirmarVenda(id, { versao, parcelas, primeiroVencimento, usuarioId }) {
    return transacao(async (trx) => {
      const { id: empresaId } = await obterEmpresaAtiva(trx);
      const venda = await vendaRepository.buscarPorId(empresaId, id, { trx });
      if (!venda) throw erroVendaNaoEncontrada();
      if (!podeTransicionar(venda.status, STATUS_VENDA.CONFIRMADA)) {
        throw erroStatusInvalido(venda.status);
      }

      const itens = await vendaRepository.buscarItens(empresaId, id, { trx });
      if (itens.length === 0) throw erroVendaSemItens();
      if (totalEhZero(venda.total)) throw erroTotalZero();
      await garantirClienteAtivo({ consultaClientes, empresaId, clienteId: venda.clienteId, trx });
      await buscarItensAtivos({ consultaItens, empresaId, itens, trx });

      const vencimento = primeiroVencimento ?? venda.dataVenda;
      if (vencimento < venda.dataVenda) throw erroPrimeiroVencimentoInvalido();

      const agora = clock.now();
      const numero = await numeracao.proximo({ empresaId, tipo: NUMERACAO_VENDA }, trx);
      const linhas = await vendaRepository.atualizar(
        empresaId,
        id,
        versao,
        {
          status: STATUS_VENDA.CONFIRMADA,
          numero,
          confirmadaEm: agora,
          confirmadaPor: usuarioId,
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
          acao: ACOES_AUDITORIA.CONFIRMADA,
          usuarioId,
          agora,
        },
        trx,
      );

      const contas = {
        empresaId,
        venda: {
          id,
          numero,
          clienteId: venda.clienteId,
          dataVenda: venda.dataVenda,
          total: venda.total,
        },
        parcelas: dividirEmParcelas({
          total: venda.total,
          quantidade: parcelas,
          primeiroVencimento: vencimento,
        }),
        agora,
        trx,
      };
      for (const { gerar } of contasReceberDaVenda) await gerar(contas);

      return montarVenda({ empresaId, id, trx });
    });
  };
}
