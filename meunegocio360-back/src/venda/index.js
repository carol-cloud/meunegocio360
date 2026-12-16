// API pública da feature venda (RF-BE-007, RNF-BE-05). Recebe por injeção tudo o que vem de outras
// features: empresa ativa, consultas somente leitura e a porta de contas a receber.
import { criarExecutorDeTransacao } from '../shared/db/knex.js';
import { makeVendaController } from './api/controller.js';
import { criarVendaRouter } from './api/routes.js';
import { makeCancelarVendaUseCase } from './application/cancelar-venda.js';
import { makeConfirmarVendaUseCase } from './application/confirmar-venda.js';
import { makeConsultarVendaUseCase } from './application/consultar-venda.js';
import { makeCriarVendaUseCase } from './application/criar-venda.js';
import { makeEditarVendaUseCase } from './application/editar-venda.js';
import { erroVendaComContaPaga } from './application/erros.js';
import { makeExcluirVendaUseCase } from './application/excluir-venda.js';
import { makeListarVendasUseCase } from './application/listar-vendas.js';
import { criarMontadorDeVenda } from './application/montar-venda.js';
import { criarVendaRepository } from './infra/venda-repository.js';

// Lançado pela implementação de `cancelar` da porta abaixo (RN-10).
export { erroVendaComContaPaga };

/**
 * Porta de contas a receber da venda (RN-08, RN-10), implementada pelo RF-BE-008. Todas as funções
 * rodam na transação da venda: usam o `trx` recebido, e qualquer exceção desfaz a operação inteira.
 *
 * @typedef {object} ContasReceberDaVenda
 * @property {(contexto: {
 *   empresaId: string,
 *   venda: { id: string, numero: number, clienteId: string, dataVenda: string, total: string },
 *   parcelas: { parcela: number, totalParcelas: number, valor: string, vencimento: string }[],
 *   agora: Date,
 *   trx: import('knex').Knex.Transaction,
 * }) => Promise<void>} gerar Cria uma conta por parcela, já calculada.
 * @property {(contexto: {
 *   empresaId: string, vendaId: string, motivo: string, usuarioId: string, agora: Date,
 *   trx: import('knex').Knex.Transaction,
 * }) => Promise<void>} cancelar Cancela as contas em aberto; lança erroVendaComContaPaga se houver paga.
 * @property {(contexto: {
 *   empresaId: string, vendaId: string, trx: import('knex').Knex.Transaction,
 * }) => Promise<{ id: string, parcela: number, totalParcelas: number, valor: string,
 *   vencimento: string }[]>} resumir
 */

/**
 * @param {object} dependencias
 * @param {import('knex').Knex} dependencias.knex
 * @param {{ now: () => Date }} dependencias.clock
 * @param {(trx?: object) => Promise<{ id: string, fusoHorario: string }>} dependencias.obterEmpresaAtiva
 * @param {object} dependencias.consultaClientes
 * @param {object} dependencias.consultaItens
 * @param {object} dependencias.consultaUsuarios
 * @param {object} dependencias.auditoria
 * @param {object} dependencias.numeracao
 * @param {ContasReceberDaVenda[]} [dependencias.contasReceberDaVenda]
 */
export function criarModuloVenda({
  knex,
  clock,
  obterEmpresaAtiva,
  consultaClientes,
  consultaItens,
  consultaUsuarios,
  auditoria,
  numeracao,
  contasReceberDaVenda = [],
}) {
  const vendaRepository = criarVendaRepository(knex);
  const dependencias = {
    transacao: criarExecutorDeTransacao(knex),
    vendaRepository,
    obterEmpresaAtiva,
    consultaClientes,
    consultaItens,
    auditoria,
    numeracao,
    contasReceberDaVenda,
    clock,
    montarVenda: criarMontadorDeVenda({
      vendaRepository,
      consultaClientes,
      consultaUsuarios,
      auditoria,
      contasReceberDaVenda,
    }),
  };

  const controller = makeVendaController({
    listarVendas: makeListarVendasUseCase(dependencias),
    consultarVenda: makeConsultarVendaUseCase(dependencias),
    criarVenda: makeCriarVendaUseCase(dependencias),
    editarVenda: makeEditarVendaUseCase(dependencias),
    excluirVenda: makeExcluirVendaUseCase(dependencias),
    confirmarVenda: makeConfirmarVendaUseCase(dependencias),
    cancelarVenda: makeCancelarVendaUseCase(dependencias),
  });

  return {
    router: criarVendaRouter({ controller }),
    // RN-13: verificadores de vínculo, com venda em qualquer status.
    clientePossuiVenda: ({ clienteId, empresaId, trx }) =>
      vendaRepository.existeVendaDoCliente(empresaId, clienteId, { trx }),
    itemPossuiVenda: ({ itemId, empresaId, trx }) =>
      vendaRepository.existeVendaDoItem(empresaId, itemId, { trx }),
    // Número das vendas, para as contas a receber (RF-BE-008).
    buscarResumos: ({ empresaId, ids, trx }) =>
      vendaRepository.buscarResumos(empresaId, ids, { trx }),
  };
}
