// Cálculo monetário exato em BigInt (RF-FE-007, RNF-FE-28, RNF-033): dinheiro em centavos e
// quantidade em milésimos, nunca Number/float. Reproduz a regra do servidor (RF-BE-007, RN-04).
// Os textos de moeda em pt-BR ficam em moeda.js.
import { agruparMilhares, lerDecimal, semZerosAEsquerda } from './moeda.js';

// Quantidade máxima: 999.999,999 (RF-BE-007, RN-03).
const FORMATO_QUANTIDADE = Object.freeze({ digitosInteiros: 6, casas: 3 });

function paraInteiroEscalado(decimal, casas) {
  const [inteiro, fracao = ''] = String(decimal).split('.');
  return BigInt(inteiro + fracao.padEnd(casas, '0'));
}

// "89.9" → 8990n
export const paraCentavos = (decimal) => paraInteiroEscalado(decimal, 2);

// "2.5" → 2500n
export const paraMilesimos = (decimal) => paraInteiroEscalado(decimal, 3);

// 8990n → "89.90" (valores não negativos)
export function deCentavos(centavos) {
  const digitos = centavos.toString().padStart(3, '0');
  return `${digitos.slice(0, -2)}.${digitos.slice(-2)}`;
}

// Quantidade × preço (decimais em string), arredondado a 2 casas com half-up: "1.5" × "0.05" = "0.08".
export function totalDaLinha(quantidade, preco) {
  return deCentavos((paraMilesimos(quantidade) * paraCentavos(preco) + 500n) / 1000n);
}

// Soma de decimais em string: ["224.75", "150.00"] → "374.75".
export function somarValores(valores) {
  return deCentavos(valores.reduce((soma, valor) => soma + paraCentavos(valor), 0n));
}

export const ehZero = (valor) => paraCentavos(valor) === 0n;

// Quantidade digitada em pt-BR ("2,5") em decimal em string ("2.500"). Devolve { decimal } ou
// { erro }, com os códigos de lerDecimal e também 'ZERO'.
export function decimalDeQuantidade(texto) {
  const resultado = lerDecimal(texto, FORMATO_QUANTIDADE);
  if (resultado.decimal && paraMilesimos(resultado.decimal) === 0n) return { erro: 'ZERO' };
  return resultado;
}

// "2.500" → "2,5"; "1234.000" → "1.234"; ausente → ''.
export function formatarQuantidade(decimal) {
  if (decimal === null || decimal === undefined || decimal === '') return '';
  const [inteiro, fracao = ''] = String(decimal).split('.');
  const casas = fracao.replace(/0+$/, '');
  return `${agruparMilhares(semZerosAEsquerda(inteiro))}${casas ? `,${casas}` : ''}`;
}
