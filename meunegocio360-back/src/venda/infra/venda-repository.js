import { randomUUID } from 'node:crypto';
import { binarioParaUuid, uuidParaBinario } from '../../shared/db/uuid.js';
import { erroClienteInvalido, erroItemInvalido } from '../application/erros.js';

const COLUNAS = [
  'id',
  'cliente_id',
  'numero',
  'status',
  'data_venda',
  'observacao',
  'total',
  'confirmada_em',
  'confirmada_por',
  'cancelada_em',
  'cancelada_por',
  'motivo_cancelamento',
  'criado_em',
  'atualizado_em',
  'versao',
];

// RN-05: só o snapshot gravado na venda, sem join com item_catalogo.
const COLUNAS_ITEM = [
  'id',
  'item_catalogo_id',
  'codigo',
  'nome',
  'tipo',
  'unidade',
  'quantidade',
  'preco_unitario',
  'total',
];

// RNF-BE-16: o sort da API é mapeado para uma coluna conhecida, nunca usado diretamente.
const COLUNA_DE_ORDENACAO = Object.freeze({
  dataVenda: 'data_venda',
  numero: 'numero',
  total: 'total',
  criadoEm: 'criado_em',
});

const uuidOuNulo = (valor) => (valor ? binarioParaUuid(valor) : null);

// RNF-033: o pg devolve NUMERIC e DATE como string; valores e datas não passam por Number nem Date.
function paraVenda(linha) {
  return {
    id: binarioParaUuid(linha.id),
    clienteId: binarioParaUuid(linha.cliente_id),
    numero: linha.numero,
    status: linha.status,
    dataVenda: linha.data_venda,
    observacao: linha.observacao,
    total: linha.total,
    confirmadaEm: linha.confirmada_em,
    confirmadaPor: uuidOuNulo(linha.confirmada_por),
    canceladaEm: linha.cancelada_em,
    canceladaPor: uuidOuNulo(linha.cancelada_por),
    motivoCancelamento: linha.motivo_cancelamento,
    criadoEm: linha.criado_em,
    atualizadoEm: linha.atualizado_em,
    versao: Number(linha.versao),
  };
}

function paraItem(linha) {
  return {
    id: binarioParaUuid(linha.id),
    itemCatalogoId: binarioParaUuid(linha.item_catalogo_id),
    codigo: linha.codigo,
    nome: linha.nome,
    tipo: linha.tipo,
    unidade: linha.unidade,
    quantidade: linha.quantidade,
    precoUnitario: linha.preco_unitario,
    total: linha.total,
  };
}

function paraLinha(dados) {
  const linha = {};
  if ('clienteId' in dados) linha.cliente_id = uuidParaBinario(dados.clienteId);
  if ('numero' in dados) linha.numero = dados.numero;
  if ('status' in dados) linha.status = dados.status;
  if ('dataVenda' in dados) linha.data_venda = dados.dataVenda;
  if ('observacao' in dados) linha.observacao = dados.observacao ?? null;
  if ('total' in dados) linha.total = dados.total;
  if ('confirmadaEm' in dados) linha.confirmada_em = dados.confirmadaEm;
  if ('confirmadaPor' in dados) linha.confirmada_por = uuidParaBinario(dados.confirmadaPor);
  if ('canceladaEm' in dados) linha.cancelada_em = dados.canceladaEm;
  if ('canceladaPor' in dados) linha.cancelada_por = uuidParaBinario(dados.canceladaPor);
  if ('motivoCancelamento' in dados) linha.motivo_cancelamento = dados.motivoCancelamento;
  return linha;
}

// RNF-BE-15: cliente ou item excluído por outra transação entre a validação e a gravação.
const PG_VIOLACAO_DE_CHAVE_ESTRANGEIRA = '23503'; // SQLSTATE foreign_key_violation

function traduzirErro(erro) {
  if (erro?.code === PG_VIOLACAO_DE_CHAVE_ESTRANGEIRA) {
    if (erro.constraint === 'fk_venda_cliente') return erroClienteInvalido();
    if (erro.constraint === 'fk_item_venda_item_catalogo') return erroItemInvalido();
  }
  return erro;
}

// RN-14: filtros combinados (E); a busca compara o número ou os clientes achados pelo nome.
function aplicarFiltros(consulta, { status, clienteId, de, ate, busca }) {
  if (status !== 'TODAS') consulta.where('status', status);
  if (clienteId) consulta.where('cliente_id', uuidParaBinario(clienteId));
  if (de) consulta.where('data_venda', '>=', de);
  if (ate) consulta.where('data_venda', '<=', ate);
  if (busca) {
    consulta.where((qb) => {
      qb.whereRaw('cliente_id = ANY(?::uuid[])', [busca.clienteIds]);
      if (busca.numero !== null) qb.orWhere('numero', busca.numero);
    });
  }
  return consulta;
}

// Repositório de vendas (RNF-BE-03/04, RNF-BE-26): todo método filtra por empresa_id.
export function criarVendaRepository(knex) {
  const daEmpresa = (empresaId, trx) =>
    (trx ?? knex)('venda').where('empresa_id', uuidParaBinario(empresaId));

  const itensDaEmpresa = (empresaId, trx) =>
    (trx ?? knex)('item_venda').where('empresa_id', uuidParaBinario(empresaId));

  return {
    async listar(empresaId, { page, size, sort, ...filtros }, trx) {
      const filtrada = aplicarFiltros(daEmpresa(empresaId, trx), filtros);
      const [{ total }] = await filtrada.clone().count({ total: '*' });
      const linhas = await filtrada
        .select(COLUNAS)
        .orderBy([
          // Rascunhos não têm número: ficam no fim em qualquer direção.
          { column: COLUNA_DE_ORDENACAO[sort.campo], order: sort.direcao, nulls: 'last' },
          { column: 'criado_em', order: sort.direcao },
          { column: 'id', order: 'asc' },
        ])
        .limit(size)
        .offset(page * size);
      return { vendas: linhas.map(paraVenda), total: Number(total) };
    },

    async buscarPorId(empresaId, id, { trx } = {}) {
      const linha = await daEmpresa(empresaId, trx)
        .select(COLUNAS)
        .where('id', uuidParaBinario(id))
        .first();
      return linha ? paraVenda(linha) : null;
    },

    async buscarItens(empresaId, vendaId, { trx } = {}) {
      const linhas = await itensDaEmpresa(empresaId, trx)
        .select(COLUNAS_ITEM)
        .where('venda_id', uuidParaBinario(vendaId))
        .orderBy('ordem');
      return linhas.map(paraItem);
    },

    async buscarResumos(empresaId, ids, { trx } = {}) {
      if (ids.length === 0) return [];
      const linhas = await daEmpresa(empresaId, trx)
        .select(['id', 'numero'])
        .whereIn('id', ids.map(uuidParaBinario));
      return linhas.map((linha) => ({ id: binarioParaUuid(linha.id), numero: linha.numero }));
    },

    async existeVendaDoCliente(empresaId, clienteId, { trx } = {}) {
      return Boolean(
        await daEmpresa(empresaId, trx).where('cliente_id', uuidParaBinario(clienteId)).first('id'),
      );
    },

    async existeVendaDoItem(empresaId, itemCatalogoId, { trx } = {}) {
      return Boolean(
        await itensDaEmpresa(empresaId, trx)
          .where('item_catalogo_id', uuidParaBinario(itemCatalogoId))
          .first('id'),
      );
    },

    async inserir(empresaId, { id, agora, ...dados }, trx) {
      try {
        await (trx ?? knex)('venda').insert({
          id: uuidParaBinario(id),
          empresa_id: uuidParaBinario(empresaId),
          ...paraLinha(dados),
          criado_em: agora,
          atualizado_em: agora,
          versao: 0,
        });
      } catch (erro) {
        throw traduzirErro(erro);
      }
    },

    async inserirItens(empresaId, vendaId, itens, agora, trx) {
      if (itens.length === 0) return;
      try {
        await (trx ?? knex)('item_venda').insert(
          itens.map((item, ordem) => ({
            id: randomUUID(),
            empresa_id: uuidParaBinario(empresaId),
            venda_id: uuidParaBinario(vendaId),
            item_catalogo_id: uuidParaBinario(item.itemCatalogoId),
            ordem,
            codigo: item.codigo,
            nome: item.nome,
            tipo: item.tipo,
            unidade: item.unidade,
            quantidade: item.quantidade,
            preco_unitario: item.precoUnitario,
            total: item.total,
            criado_em: agora,
            atualizado_em: agora,
            versao: 0,
          })),
        );
      } catch (erro) {
        throw traduzirErro(erro);
      }
    },

    // RNF-BE-28: controle otimista. Retorna o número de linhas afetadas (0 = versão divergente).
    async atualizar(empresaId, id, versao, dados, agora, trx) {
      try {
        return await daEmpresa(empresaId, trx)
          .where({ id: uuidParaBinario(id), versao })
          .update({
            ...paraLinha(dados),
            atualizado_em: agora,
            versao: knex.raw('versao + 1'),
          });
      } catch (erro) {
        throw traduzirErro(erro);
      }
    },

    async excluirItens(empresaId, vendaId, trx) {
      return itensDaEmpresa(empresaId, trx).where('venda_id', uuidParaBinario(vendaId)).delete();
    },

    // Os itens saem por ON DELETE CASCADE. O filtro de status protege contra corrida (RN-06).
    async excluirRascunho(empresaId, id, trx) {
      return daEmpresa(empresaId, trx)
        .where({ id: uuidParaBinario(id), status: 'RASCUNHO' })
        .delete();
    },
  };
}
