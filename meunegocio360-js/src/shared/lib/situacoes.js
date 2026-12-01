// Opções do filtro de situação das listagens de registros mestres (RF-FE-003, reutilizado pelo
// RF-FE-004; padrão Ativos). Valores do parâmetro `situacao` da API (RF-BE-003, RF-BE-004).
export const SITUACOES = Object.freeze([
  { valor: 'ATIVO', rotulo: 'Ativos' },
  { valor: 'INATIVO', rotulo: 'Inativos' },
  { valor: 'TODOS', rotulo: 'Todos' },
]);
