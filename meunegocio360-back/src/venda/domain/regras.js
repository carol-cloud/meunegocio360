import { somarMeses } from '../../shared/datas.js';
import { deCentavos, dividirComHalfUp, paraCentavos, paraMilesimos } from '../../shared/decimal.js';

// Regras de negócio puras do RF-BE-007 (sem Express nem Knex, RNF-010).

export const STATUS_VENDA = Object.freeze({
  RASCUNHO: 'RASCUNHO',
  CONFIRMADA: 'CONFIRMADA',
  CANCELADA: 'CANCELADA',
});

export const FILTROS_STATUS = Object.freeze([...Object.values(STATUS_VENDA), 'TODAS']);

// Identificação da venda em registro_auditoria e em contador_numeracao.
export const ENTIDADE_VENDA = 'VENDA';
export const NUMERACAO_VENDA = 'VENDA';

export const ACOES_AUDITORIA = Object.freeze({
  CONFIRMADA: 'VENDA_CONFIRMADA',
  CANCELADA: 'VENDA_CANCELADA',
});

// RN-06: CANCELADA é estado final.
const TRANSICOES = Object.freeze({
  RASCUNHO: Object.freeze(['CONFIRMADA']),
  CONFIRMADA: Object.freeze(['CANCELADA']),
  CANCELADA: Object.freeze([]),
});

export function podeTransicionar(statusAtual, statusNovo) {
  return TRANSICOES[statusAtual].includes(statusNovo);
}

// RN-06: somente rascunhos podem ser editados ou excluídos.
export function ehRascunho(venda) {
  return venda.status === STATUS_VENDA.RASCUNHO;
}

const LIMITE_EM_CENTAVOS = paraCentavos('9999999999.99');

// RN-04: milésimos x centavos = milésimos de centavo; o half-up é aplicado por item. Devolve os
// totais em texto, ou null quando um item ou a venda excede o limite.
export function calcularTotais(itens) {
  let soma = 0n;
  const totaisDosItens = [];
  for (const { quantidade, precoUnitario } of itens) {
    const total = dividirComHalfUp(paraMilesimos(quantidade) * paraCentavos(precoUnitario), 1000n);
    soma += total;
    if (total > LIMITE_EM_CENTAVOS || soma > LIMITE_EM_CENTAVOS) return null;
    totaisDosItens.push(deCentavos(total));
  }
  return { totaisDosItens, total: deCentavos(soma) };
}

// RN-07: a conta a receber exige valor positivo.
export function totalEhZero(total) {
  return paraCentavos(total) === 0n;
}

// RN-08: valor truncado em centavos, com a diferença na última parcela. Os vencimentos partem
// sempre do primeiro, para que 31/01 gere 28/02 e depois 31/03.
export function dividirEmParcelas({ total, quantidade, primeiroVencimento }) {
  const totalEmCentavos = paraCentavos(total);
  const n = BigInt(quantidade);
  const base = totalEmCentavos / n;
  return Array.from({ length: quantidade }, (_, indice) => ({
    parcela: indice + 1,
    totalParcelas: quantidade,
    valor: deCentavos(indice === quantidade - 1 ? totalEmCentavos - base * (n - 1n) : base),
    vencimento: somarMeses(primeiroVencimento, indice),
  }));
}
