import { randomUUID } from 'node:crypto';
import { binarioParaUuid, uuidParaBinario } from '../db/uuid.js';

// Trilha de auditoria append-only (RF-BE-007, RN-12): não há métodos de alteração nem de
// exclusão, e o banco os rejeita por trigger. O `detalhe` NUNCA leva dados pessoais (RNF-025).
export function criarAuditoria({ knex }) {
  return {
    // O `trx` é o da operação auditada: se ela for desfeita, o registro também é.
    async registrar(
      { empresaId, entidade, entidadeId, acao, usuarioId, detalhe = null, agora },
      trx,
    ) {
      await (trx ?? knex)('registro_auditoria').insert({
        id: randomUUID(),
        empresa_id: uuidParaBinario(empresaId),
        entidade,
        entidade_id: uuidParaBinario(entidadeId),
        acao,
        usuario_id: usuarioId ? uuidParaBinario(usuarioId) : null,
        ocorrido_em: agora,
        detalhe,
      });
    },

    // Histórico em ordem cronológica. `usuarioId` nulo significa "Sistema".
    async listar({ empresaId, entidade, entidadeId }, trx) {
      const linhas = await (trx ?? knex)('registro_auditoria')
        .select(['acao', 'usuario_id', 'ocorrido_em', 'detalhe'])
        .where({
          empresa_id: uuidParaBinario(empresaId),
          entidade,
          entidade_id: uuidParaBinario(entidadeId),
        })
        .orderBy([{ column: 'ocorrido_em' }, { column: 'id' }]);
      return linhas.map((linha) => ({
        acao: linha.acao,
        usuarioId: linha.usuario_id ? binarioParaUuid(linha.usuario_id) : null,
        ocorridoEm: linha.ocorrido_em,
        detalhe: linha.detalhe,
      }));
    },
  };
}
