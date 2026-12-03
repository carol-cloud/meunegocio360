// RF-BE-001 — Modelo de dados: tabela usuario.
// IDs em uuid nativo e datas em timestamptz(6), sempre em UTC (RNF-BE-22, ADR 0002).
export async function up(knex) {
  await knex.schema.createTable('usuario', (table) => {
    table.uuid('id').notNullable().primary();
    table.string('nome', 120).notNullable();
    table.string('email', 160).notNullable().unique('uk_usuario_email');
    table.string('senha_hash', 60).notNullable();
    table.string('perfil', 20).notNullable().checkIn(['ADMIN', 'USUARIO'], 'ck_usuario_perfil');
    table.boolean('ativo').notNullable().defaultTo(true);
    table.integer('tentativas_falhas').notNullable().defaultTo(0);
    table.timestamp('bloqueado_ate', { useTz: true, precision: 6 }).nullable();
    table.timestamp('ultimo_login_em', { useTz: true, precision: 6 }).nullable();
    table.timestamp('criado_em', { useTz: true, precision: 6 }).notNullable();
    table.timestamp('atualizado_em', { useTz: true, precision: 6 }).notNullable();
    table.bigInteger('versao').notNullable().defaultTo(0);
  });
}

export async function down(knex) {
  await knex.schema.dropTable('usuario');
}
