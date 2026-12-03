// RF-BE-002 — Modelo de dados: tabela empresa (única tabela de negócio sem empresa_id).
export async function up(knex) {
  await knex.schema.createTable('empresa', (table) => {
    table.uuid('id').notNullable().primary();
    table.string('razao_social', 150).notNullable();
    table.string('nome_fantasia', 150).nullable();
    table.specificType('cnpj', 'CHAR(14)').notNullable().unique({ indexName: 'uk_empresa_cnpj' });
    table.string('email', 160).nullable();
    table.string('telefone', 11).nullable();
    table.string('fuso_horario', 50).notNullable().defaultTo('America/Sao_Paulo');
    table.specificType('moeda', 'CHAR(3)').notNullable().defaultTo('BRL');
    table.boolean('ativa').notNullable().defaultTo(true);
    table.timestamp('criado_em', { useTz: true, precision: 6 }).notNullable();
    table.timestamp('atualizado_em', { useTz: true, precision: 6 }).notNullable();
    table.bigInteger('versao').notNullable().defaultTo(0);
  });

  // RN-02: índice único parcial, restrito às linhas com ativa = true. Assim, só uma empresa
  // pode estar ativa, e as inativas não entram no índice.
  await knex.raw('CREATE UNIQUE INDEX uk_empresa_ativa_unica ON empresa (ativa) WHERE ativa');
}

export async function down(knex) {
  await knex.schema.dropTable('empresa');
}
