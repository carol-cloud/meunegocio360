// Moeda em pt-BR (RNF-FE-28, RF-FE-005): exibida e digitada como "1.234,50" e trafegada como
// decimal em string ("1234.50", RNF-033). Tudo é feito sobre texto, nunca com Number/float, para
// não haver erro de arredondamento.

// Parte inteira com até 10 dígitos e até 2 casas: máximo 9.999.999.999,99 (RF-BE-005, RN-03).
const MAX_CASAS = 2;
const FORMATO_MOEDA = Object.freeze({ digitosInteiros: 10, casas: MAX_CASAS });

export function agruparMilhares(inteiro) {
  return inteiro.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

export function semZerosAEsquerda(inteiro) {
  return inteiro.replace(/^0+(?=\d)/, '');
}

// Durante a digitação: só dígitos, ponto, vírgula e um sinal de menos inicial (que a validação
// rejeita com mensagem própria, em vez de a máscara escondê-lo).
export function mascararMoeda(texto) {
  const valor = String(texto ?? '');
  const negativo = valor.trimStart().startsWith('-');
  const limpo = valor.replace(/[^\d.,]/g, '');
  return negativo ? `-${limpo}` : limpo;
}

// Converte o texto digitado em pt-BR ("1.234,5", "R$ 89,90", "0") em decimal em string.
// Devolve { decimal } quando válido, ou { erro } com 'VAZIO' | 'NEGATIVO' | 'FORMATO' |
// 'CASAS' | 'MAXIMO'.
export function decimalDeMoeda(texto) {
  return lerDecimal(texto, FORMATO_MOEDA);
}

// Leitura comum a moeda e quantidade (money.js), com limite de dígitos inteiros e de casas.
export function lerDecimal(texto, { digitosInteiros, casas }) {
  const valor = String(texto ?? '')
    .replace(/R\$/g, '')
    .replace(/\s/g, '');
  if (valor === '') return { erro: 'VAZIO' };
  if (valor.startsWith('-')) return { erro: 'NEGATIVO' };
  if (!/^[\d.]*(,\d*)?$/.test(valor) || !/\d/.test(valor)) return { erro: 'FORMATO' };

  const [inteiroComPontos, fracao = ''] = valor.split(',');
  // Pontos são separadores de milhar: precisam formar grupos de 3 dígitos.
  if (inteiroComPontos.includes('.') && !/^\d{1,3}(\.\d{3})+$/.test(inteiroComPontos)) {
    return { erro: 'FORMATO' };
  }
  if (fracao.length > casas) return { erro: 'CASAS' };

  const inteiro = semZerosAEsquerda(inteiroComPontos.replace(/\./g, '') || '0');
  if (inteiro.length > digitosInteiros) return { erro: 'MAXIMO' };
  return { decimal: `${inteiro}.${fracao.padEnd(casas, '0')}` };
}

// "1234.5" → "1.234,50"; valores ausentes viram ''.
export function formatarMoeda(decimal) {
  if (decimal === null || decimal === undefined || decimal === '') return '';
  const [inteiro, centavos = ''] = String(decimal).split('.');
  return `${agruparMilhares(semZerosAEsquerda(inteiro || '0'))},${centavos.padEnd(MAX_CASAS, '0').slice(0, MAX_CASAS)}`;
}

// "0" → "R$ 0,00"; ausente → "—".
export function formatarReais(decimal) {
  const valor = formatarMoeda(decimal);
  return valor ? `R$ ${valor}` : '—';
}
