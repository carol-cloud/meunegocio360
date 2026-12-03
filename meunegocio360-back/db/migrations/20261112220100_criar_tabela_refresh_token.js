// RF-BE-001 — Modelo de dados: tabela refresh_token (apenas o hash SHA-256 do token, RN-09).
export async function up(knex) {
  await knex.schema.createTable('refresh_token', (table) => {
    table.uuid('id').notNullable().primary();
    table.uuid('usuario_id').notNullable();
    table.uuid('familia_id').notNullable();
    table.specificType('token_hash', 'CHAR(64)').notNullable().unique('uk_refresh_token_hash');
    table.timestamp('expira_em', { useTz: true, precision: 6 }).notNullable();
    table.timestamp('revogado_em', { useTz: true, precision: 6 }).nullable();
    table.timestamp('criado_em', { useTz: true, precision: 6 }).notNullable();

    table.index(['usuario_id'], 'ix_refresh_token_usuario');
    table.index(['familia_id'], 'ix_refresh_token_familia');
    table.foreign('usuario_id', 'fk_refresh_token_usuario').references('id').inTable('usuario');
  });
}

export async function down(knex) {
  await knex.schema.dropTable('refresh_token');
}
