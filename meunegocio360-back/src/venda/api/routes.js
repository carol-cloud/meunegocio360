import express from 'express';
import { exigirPerfil } from '../../shared/security/autorizacao.js';
import { PERFIS } from '../../shared/security/perfis.js';

/**
 * @openapi
 * components:
 *   schemas:
 *     ItemVendaRequest:
 *       type: object
 *       additionalProperties: false
 *       required: [itemCatalogoId, quantidade]
 *       properties:
 *         itemCatalogoId: { type: string, format: uuid, description: 'Item ativo do catálogo da empresa.' }
 *         quantidade: { type: string, pattern: '^\d{1,6}(\.\d{1,3})?$', description: 'Decimal em texto, maior que zero, até 3 casas.', example: '2.500' }
 *         precoUnitario: { type: string, pattern: '^\d{1,10}(\.\d{1,2})?$', nullable: true, description: 'Decimal em texto, até 2 casas. Padrão: preço atual do catálogo.', example: '89.90' }
 *     VendaRequest:
 *       type: object
 *       additionalProperties: false
 *       required: [clienteId]
 *       properties:
 *         clienteId: { type: string, format: uuid, description: 'Cliente ativo da empresa.' }
 *         dataVenda: { type: string, format: date, nullable: true, description: 'Padrão: hoje no fuso da empresa.', example: '2026-12-10' }
 *         observacao: { type: string, maxLength: 500, nullable: true, example: Entrega na loja }
 *         itens:
 *           type: array
 *           maxItems: 100
 *           default: []
 *           items: { $ref: '#/components/schemas/ItemVendaRequest' }
 *     VendaUpdateRequest:
 *       type: object
 *       additionalProperties: false
 *       required: [clienteId, versao]
 *       description: Substitui todos os itens do rascunho.
 *       properties:
 *         clienteId: { type: string, format: uuid }
 *         dataVenda: { type: string, format: date, nullable: true, description: 'Padrão: hoje no fuso da empresa.', example: '2026-12-10' }
 *         observacao: { type: string, maxLength: 500, nullable: true }
 *         itens:
 *           type: array
 *           maxItems: 100
 *           default: []
 *           items: { $ref: '#/components/schemas/ItemVendaRequest' }
 *         versao: { type: integer, minimum: 0, example: 0 }
 *     VendaConfirmacaoRequest:
 *       type: object
 *       additionalProperties: false
 *       required: [versao]
 *       properties:
 *         versao: { type: integer, minimum: 0, example: 1 }
 *         parcelas: { type: integer, minimum: 1, maximum: 12, default: 1, example: 3 }
 *         primeiroVencimento: { type: string, format: date, nullable: true, description: 'Padrão: dataVenda. Não pode ser anterior a ela.', example: '2027-01-10' }
 *     VendaCancelamentoRequest:
 *       type: object
 *       additionalProperties: false
 *       required: [versao, motivo]
 *       properties:
 *         versao: { type: integer, minimum: 0, example: 2 }
 *         motivo: { type: string, minLength: 5, maxLength: 300, example: Cliente desistiu da compra }
 *     ClienteDaVenda:
 *       type: object
 *       properties:
 *         id: { type: string, format: uuid, example: 6c1f0a52-3b7e-4f0e-9a3e-2f7a1d5b8c90 }
 *         nome: { type: string, example: Maria da Silva }
 *         documento: { type: string, example: '52998224725' }
 *     UsuarioDaVenda:
 *       type: object
 *       nullable: true
 *       properties:
 *         id: { type: string, format: uuid }
 *         nome: { type: string, example: Carlos Operador }
 *     ItemVenda:
 *       type: object
 *       properties:
 *         id: { type: string, format: uuid }
 *         itemCatalogoId: { type: string, format: uuid }
 *         codigo: { type: string, nullable: true, example: MSE-01 }
 *         nome: { type: string, example: Mouse sem fio }
 *         tipo: { type: string, enum: [PRODUTO, SERVICO], example: PRODUTO }
 *         unidade: { type: string, example: UN }
 *         quantidade: { type: string, example: '2.500' }
 *         precoUnitario: { type: string, example: '89.90' }
 *         total: { type: string, example: '224.75' }
 *     VendaResumo:
 *       type: object
 *       properties:
 *         id: { type: string, format: uuid, example: 0b6c3f4e-8d21-4a77-9c1e-5a2d7e9f1a30 }
 *         numero: { type: integer, nullable: true, description: 'Nulo em rascunhos.', example: 128 }
 *         status: { type: string, enum: [RASCUNHO, CONFIRMADA, CANCELADA], example: CONFIRMADA }
 *         cliente: { $ref: '#/components/schemas/ClienteDaVenda' }
 *         dataVenda: { type: string, format: date, example: '2026-12-10' }
 *         total: { type: string, example: '224.75' }
 *         criadoEm: { type: string, format: date-time }
 *         atualizadoEm: { type: string, format: date-time }
 *         versao: { type: integer, example: 1 }
 *     Venda:
 *       allOf:
 *         - $ref: '#/components/schemas/VendaResumo'
 *         - type: object
 *           properties:
 *             observacao: { type: string, nullable: true, example: Entrega na loja }
 *             itens:
 *               type: array
 *               items: { $ref: '#/components/schemas/ItemVenda' }
 *             confirmadaEm: { type: string, format: date-time, nullable: true }
 *             confirmadaPor: { $ref: '#/components/schemas/UsuarioDaVenda' }
 *             canceladaEm: { type: string, format: date-time, nullable: true }
 *             canceladaPor: { $ref: '#/components/schemas/UsuarioDaVenda' }
 *             motivoCancelamento: { type: string, nullable: true }
 *             contasReceber:
 *               type: array
 *               description: Resumo das contas geradas. Vazio até a implementação do RF-BE-008.
 *               items:
 *                 type: object
 *                 properties:
 *                   id: { type: string, format: uuid }
 *                   parcela: { type: integer, example: 1 }
 *                   totalParcelas: { type: integer, example: 1 }
 *                   valor: { type: string, example: '224.75' }
 *                   vencimento: { type: string, format: date, example: '2026-12-10' }
 *             historico:
 *               type: array
 *               items:
 *                 type: object
 *                 properties:
 *                   acao: { type: string, enum: [VENDA_CONFIRMADA, VENDA_CANCELADA] }
 *                   usuario: { type: string, example: Carlos Operador }
 *                   ocorridoEm: { type: string, format: date-time }
 *                   detalhe: { type: string, nullable: true }
 *     PaginaDeVendas:
 *       type: object
 *       properties:
 *         content:
 *           type: array
 *           items: { $ref: '#/components/schemas/VendaResumo' }
 *         page: { type: integer, example: 0 }
 *         size: { type: integer, example: 20 }
 *         totalElements: { type: integer, example: 1 }
 *         totalPages: { type: integer, example: 1 }
 *   parameters:
 *     VendaId:
 *       name: id
 *       in: path
 *       required: true
 *       schema: { type: string, format: uuid }
 *   responses:
 *     VendaNaoEncontrada:
 *       description: SALE_NOT_FOUND (inclusive venda de outra empresa)
 *       content:
 *         application/problem+json:
 *           schema: { $ref: '#/components/schemas/Problema' }
 *           example:
 *             type: https://meunegocio360.com.br/problemas/venda-nao-encontrada
 *             title: Venda não encontrada
 *             status: 404
 *             detail: A venda informada não existe.
 *             instance: /api/v1/vendas/0b6c3f4e-8d21-4a77-9c1e-5a2d7e9f1a30
 *             code: SALE_NOT_FOUND
 *             traceId: 9f1c2e7a-0000-0000-0000-000000000000
 *     ConflitoVenda:
 *       description: VERSION_CONFLICT
 *       content:
 *         application/problem+json:
 *           schema: { $ref: '#/components/schemas/Problema' }
 *           example:
 *             type: https://meunegocio360.com.br/problemas/conflito-de-versao
 *             title: Conflito de versão
 *             status: 409
 *             detail: O registro foi alterado por outra pessoa. Recarregue os dados e tente novamente.
 *             instance: /api/v1/vendas/0b6c3f4e-8d21-4a77-9c1e-5a2d7e9f1a30
 *             code: VERSION_CONFLICT
 *             traceId: 9f1c2e7a-0000-0000-0000-000000000000
 *     RegraDaVenda:
 *       description: COMPANY_NOT_ACTIVE, CUSTOMER_INVALID, ITEM_INVALID, SALE_TOTAL_LIMIT_EXCEEDED ou SALE_INVALID_STATUS (edição)
 *       content:
 *         application/problem+json:
 *           schema: { $ref: '#/components/schemas/Problema' }
 *           example:
 *             type: https://meunegocio360.com.br/problemas/item-invalido
 *             title: Item inválido
 *             status: 422
 *             detail: Um ou mais itens informados não existem ou estão inativos.
 *             instance: /api/v1/vendas
 *             code: ITEM_INVALID
 *             traceId: 9f1c2e7a-0000-0000-0000-000000000000
 *             errors: [{ field: itens.0.itemCatalogoId, message: o item não existe ou está inativo }]
 *     StatusDaVenda:
 *       description: SALE_INVALID_STATUS ou COMPANY_NOT_ACTIVE
 *       content:
 *         application/problem+json:
 *           schema: { $ref: '#/components/schemas/Problema' }
 *           example:
 *             type: https://meunegocio360.com.br/problemas/venda-status-invalido
 *             title: Operação incompatível com o status da venda
 *             status: 422
 *             detail: A operação não é permitida para uma venda com status CONFIRMADA.
 *             instance: /api/v1/vendas/0b6c3f4e-8d21-4a77-9c1e-5a2d7e9f1a30
 *             code: SALE_INVALID_STATUS
 *             traceId: 9f1c2e7a-0000-0000-0000-000000000000
 *     ConfirmacaoRecusada:
 *       description: SALE_INVALID_STATUS, SALE_WITHOUT_ITEMS, SALE_TOTAL_ZERO, CUSTOMER_INVALID, ITEM_INVALID ou COMPANY_NOT_ACTIVE
 *       content:
 *         application/problem+json:
 *           schema: { $ref: '#/components/schemas/Problema' }
 *           example:
 *             type: https://meunegocio360.com.br/problemas/venda-sem-itens
 *             title: Venda sem itens
 *             status: 422
 *             detail: Inclua ao menos um item para confirmar a venda.
 *             instance: /api/v1/vendas/0b6c3f4e-8d21-4a77-9c1e-5a2d7e9f1a30/confirmacao
 *             code: SALE_WITHOUT_ITEMS
 *             traceId: 9f1c2e7a-0000-0000-0000-000000000000
 *     CancelamentoRecusado:
 *       description: SALE_INVALID_STATUS, SALE_HAS_PAID_RECEIVABLES ou COMPANY_NOT_ACTIVE
 *       content:
 *         application/problem+json:
 *           schema: { $ref: '#/components/schemas/Problema' }
 *           example:
 *             type: https://meunegocio360.com.br/problemas/venda-com-conta-paga
 *             title: Venda com conta a receber paga
 *             status: 422
 *             detail: A venda possui conta a receber paga. Estorne a baixa antes de cancelar a venda.
 *             instance: /api/v1/vendas/0b6c3f4e-8d21-4a77-9c1e-5a2d7e9f1a30/cancelamento
 *             code: SALE_HAS_PAID_RECEIVABLES
 *             traceId: 9f1c2e7a-0000-0000-0000-000000000000
 */
export function criarVendaRouter({ controller }) {
  const router = express.Router();
  // Matriz de autorização do RF-BE-007: OPERADOR_FINANCEIRO recebe 403 em todas as rotas.
  const comercial = exigirPerfil(PERFIS.ADMIN, PERFIS.OPERADOR_COMERCIAL);

  /**
   * @openapi
   * /vendas:
   *   get:
   *     tags: [Vendas]
   *     summary: Lista vendas da empresa ativa, com filtros e paginação (ADMIN, OPERADOR_COMERCIAL)
   *     parameters:
   *       - name: q
   *         in: query
   *         description: Número da venda (igual) ou parte do nome do cliente (sem distinção de acento ou caixa).
   *         schema: { type: string, maxLength: 150 }
   *       - name: status
   *         in: query
   *         schema: { type: string, enum: [RASCUNHO, CONFIRMADA, CANCELADA, TODAS], default: TODAS }
   *       - name: clienteId
   *         in: query
   *         schema: { type: string, format: uuid }
   *       - name: de
   *         in: query
   *         description: Início do intervalo de dataVenda (inclusivo).
   *         schema: { type: string, format: date }
   *       - name: ate
   *         in: query
   *         description: Fim do intervalo de dataVenda (inclusivo).
   *         schema: { type: string, format: date }
   *       - name: page
   *         in: query
   *         schema: { type: integer, minimum: 0, default: 0 }
   *       - name: size
   *         in: query
   *         schema: { type: integer, minimum: 1, maximum: 100, default: 20 }
   *       - name: sort
   *         in: query
   *         description: 'Aceita direção: `campo,asc` ou `campo,desc` (sem direção, crescente).'
   *         schema: { type: string, enum: [dataVenda, 'dataVenda,asc', 'dataVenda,desc', numero, 'numero,asc', 'numero,desc', total, 'total,asc', 'total,desc', criadoEm, 'criadoEm,asc', 'criadoEm,desc'], default: 'dataVenda,desc' }
   *     responses:
   *       200:
   *         description: Página de vendas
   *         content:
   *           application/json:
   *             schema: { $ref: '#/components/schemas/PaginaDeVendas' }
   *       400: { $ref: '#/components/responses/ValidationError' }
   *       401: { $ref: '#/components/responses/Unauthorized' }
   *       403: { $ref: '#/components/responses/Forbidden' }
   *       422: { $ref: '#/components/responses/EmpresaNaoAtiva' }
   *       500: { $ref: '#/components/responses/InternalError' }
   *   post:
   *     tags: [Vendas]
   *     summary: Cria uma venda em rascunho, com o total calculado no servidor (ADMIN, OPERADOR_COMERCIAL)
   *     requestBody:
   *       required: true
   *       content:
   *         application/json:
   *           schema: { $ref: '#/components/schemas/VendaRequest' }
   *     responses:
   *       201:
   *         description: Rascunho criado
   *         headers:
   *           Location: { description: '/api/v1/vendas/{id}', schema: { type: string } }
   *         content:
   *           application/json:
   *             schema: { $ref: '#/components/schemas/Venda' }
   *       400: { $ref: '#/components/responses/ValidationError' }
   *       401: { $ref: '#/components/responses/Unauthorized' }
   *       403: { $ref: '#/components/responses/Forbidden' }
   *       422: { $ref: '#/components/responses/RegraDaVenda' }
   *       500: { $ref: '#/components/responses/InternalError' }
   */
  router.get('/vendas', comercial, controller.listar);
  router.post('/vendas', comercial, controller.criar);

  /**
   * @openapi
   * /vendas/{id}:
   *   get:
   *     tags: [Vendas]
   *     summary: Consulta uma venda, com itens e histórico (ADMIN, OPERADOR_COMERCIAL)
   *     parameters:
   *       - $ref: '#/components/parameters/VendaId'
   *     responses:
   *       200:
   *         description: Venda
   *         content:
   *           application/json:
   *             schema: { $ref: '#/components/schemas/Venda' }
   *       400: { $ref: '#/components/responses/ValidationError' }
   *       401: { $ref: '#/components/responses/Unauthorized' }
   *       403: { $ref: '#/components/responses/Forbidden' }
   *       404: { $ref: '#/components/responses/VendaNaoEncontrada' }
   *       422: { $ref: '#/components/responses/EmpresaNaoAtiva' }
   *       500: { $ref: '#/components/responses/InternalError' }
   *   put:
   *     tags: [Vendas]
   *     summary: Edita um rascunho, substituindo todos os itens, com controle de versão (ADMIN, OPERADOR_COMERCIAL)
   *     parameters:
   *       - $ref: '#/components/parameters/VendaId'
   *     requestBody:
   *       required: true
   *       content:
   *         application/json:
   *           schema: { $ref: '#/components/schemas/VendaUpdateRequest' }
   *     responses:
   *       200:
   *         description: Rascunho atualizado
   *         content:
   *           application/json:
   *             schema: { $ref: '#/components/schemas/Venda' }
   *       400: { $ref: '#/components/responses/ValidationError' }
   *       401: { $ref: '#/components/responses/Unauthorized' }
   *       403: { $ref: '#/components/responses/Forbidden' }
   *       404: { $ref: '#/components/responses/VendaNaoEncontrada' }
   *       409: { $ref: '#/components/responses/ConflitoVenda' }
   *       422: { $ref: '#/components/responses/RegraDaVenda' }
   *       500: { $ref: '#/components/responses/InternalError' }
   *   delete:
   *     tags: [Vendas]
   *     summary: Exclui um rascunho (ADMIN, OPERADOR_COMERCIAL)
   *     parameters:
   *       - $ref: '#/components/parameters/VendaId'
   *     responses:
   *       204: { description: Rascunho excluído }
   *       400: { $ref: '#/components/responses/ValidationError' }
   *       401: { $ref: '#/components/responses/Unauthorized' }
   *       403: { $ref: '#/components/responses/Forbidden' }
   *       404: { $ref: '#/components/responses/VendaNaoEncontrada' }
   *       422: { $ref: '#/components/responses/StatusDaVenda' }
   *       500: { $ref: '#/components/responses/InternalError' }
   */
  router.get('/vendas/:id', comercial, controller.consultar);
  router.put('/vendas/:id', comercial, controller.editar);
  router.delete('/vendas/:id', comercial, controller.excluir);

  /**
   * @openapi
   * /vendas/{id}/confirmacao:
   *   post:
   *     tags: [Vendas]
   *     summary: Confirma um rascunho, atribuindo o número da venda (ADMIN, OPERADOR_COMERCIAL)
   *     parameters:
   *       - $ref: '#/components/parameters/VendaId'
   *     requestBody:
   *       required: true
   *       content:
   *         application/json:
   *           schema: { $ref: '#/components/schemas/VendaConfirmacaoRequest' }
   *     responses:
   *       200:
   *         description: Venda confirmada
   *         content:
   *           application/json:
   *             schema: { $ref: '#/components/schemas/Venda' }
   *       400: { $ref: '#/components/responses/ValidationError' }
   *       401: { $ref: '#/components/responses/Unauthorized' }
   *       403: { $ref: '#/components/responses/Forbidden' }
   *       404: { $ref: '#/components/responses/VendaNaoEncontrada' }
   *       409: { $ref: '#/components/responses/ConflitoVenda' }
   *       422: { $ref: '#/components/responses/ConfirmacaoRecusada' }
   *       500: { $ref: '#/components/responses/InternalError' }
   */
  router.post('/vendas/:id/confirmacao', comercial, controller.confirmar);

  /**
   * @openapi
   * /vendas/{id}/cancelamento:
   *   post:
   *     tags: [Vendas]
   *     summary: Cancela uma venda confirmada, preservando o histórico (ADMIN, OPERADOR_COMERCIAL)
   *     parameters:
   *       - $ref: '#/components/parameters/VendaId'
   *     requestBody:
   *       required: true
   *       content:
   *         application/json:
   *           schema: { $ref: '#/components/schemas/VendaCancelamentoRequest' }
   *     responses:
   *       200:
   *         description: Venda cancelada
   *         content:
   *           application/json:
   *             schema: { $ref: '#/components/schemas/Venda' }
   *       400: { $ref: '#/components/responses/ValidationError' }
   *       401: { $ref: '#/components/responses/Unauthorized' }
   *       403: { $ref: '#/components/responses/Forbidden' }
   *       404: { $ref: '#/components/responses/VendaNaoEncontrada' }
   *       409: { $ref: '#/components/responses/ConflitoVenda' }
   *       422: { $ref: '#/components/responses/CancelamentoRecusado' }
   *       500: { $ref: '#/components/responses/InternalError' }
   */
  router.post('/vendas/:id/cancelamento', comercial, controller.cancelar);

  return router;
}
