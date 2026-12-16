import { uuidParaBinario } from '../db/uuid.js';

// Numeração sequencial por empresa e tipo (RF-BE-007, RN-09). O incremento é um único comando
// atômico; a linha do contador fica travada até o fim da transação, e um ROLLBACK devolve o número.
export function criarNumeracao({ knex }) {
  return {
    async proximo({ empresaId, tipo }, trx) {
      if (!trx) throw new TypeError('numeracao.proximo exige uma transação');
      const [{ ultimo_numero: numero }] = await trx('contador_numeracao')
        .insert({ empresa_id: uuidParaBinario(empresaId), tipo, ultimo_numero: 1 })
        .onConflict(['empresa_id', 'tipo'])
        .merge({ ultimo_numero: knex.raw('contador_numeracao.ultimo_numero + 1') })
        .returning('ultimo_numero');
      return numero;
    },
  };
}
