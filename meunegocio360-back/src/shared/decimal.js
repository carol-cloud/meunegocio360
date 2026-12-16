// Aritmética decimal exata com inteiros em BigInt (RNF-033): dinheiro em centavos e quantidade em
// milésimos. Nunca usa Number, parseFloat ou toFixed.

function paraInteiroEscalado(texto, casas) {
  const partes = /^(\d+)(?:\.(\d+))?$/.exec(texto);
  const fracao = partes?.[2] ?? '';
  if (!partes || fracao.length > casas) {
    throw new TypeError(`Decimal inválido: esperado texto não negativo com até ${casas} casas`);
  }
  return BigInt(partes[1] + fracao.padEnd(casas, '0'));
}

// "89.9" -> 8990n
export function paraCentavos(texto) {
  return paraInteiroEscalado(texto, 2);
}

// "2.5" -> 2500n
export function paraMilesimos(texto) {
  return paraInteiroEscalado(texto, 3);
}

// 8990n -> "89.90" (valores não negativos)
export function deCentavos(centavos) {
  const digitos = centavos.toString().padStart(3, '0');
  return `${digitos.slice(0, -2)}.${digitos.slice(-2)}`;
}

// Divisão inteira com half-up (metade para cima), para operandos não negativos.
export function dividirComHalfUp(dividendo, divisor) {
  return (dividendo + divisor / 2n) / divisor;
}
