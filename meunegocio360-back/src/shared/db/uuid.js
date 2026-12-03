// Conversão UUID da aplicação <-> coluna `uuid` nativa do PostgreSQL, concentrada aqui (RNF-BE-22).
// Os nomes uuidParaBinario/binarioParaUuid vêm da época do BINARY(16) no MySQL e foram mantidos
// por compatibilidade com os repositórios (ADR 0002).
const FORMATO_UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function ehUuid(valor) {
  return typeof valor === 'string' && FORMATO_UUID.test(valor);
}

// Valor a gravar/filtrar no banco: o UUID validado, em minúsculas.
export function uuidParaBinario(uuid) {
  if (!ehUuid(uuid)) {
    throw new TypeError('UUID inválido');
  }
  return uuid.toLowerCase();
}

// O driver pg já devolve a coluna `uuid` como string no formato canônico.
export function binarioParaUuid(valor) {
  return String(valor);
}
