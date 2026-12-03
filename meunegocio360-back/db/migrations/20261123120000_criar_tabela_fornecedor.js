// RF-BE-004 — Modelo de dados: tabela fornecedor, sempre vinculada a uma empresa (RNF-096).
export async function up(knex) {
  await knex.schema.createTable('fornecedor', (table) => {
    table.uuid('id').notNullable().primary();
    table.uuid('empresa_id').notNullable();
    table
      .string('tipo_pessoa', 10)
      .notNullable()
      .checkIn(['FISICA', 'JURIDICA'], 'ck_fornecedor_tipo_pessoa');
    table.specificType('nome', 'VARCHAR(150) COLLATE sem_acento').notNullable();
    table.string('documento', 14).notNullable();
    table.string('email', 160).nullable();
    table.string('telefone', 11).nullable();
    table.boolean('ativo').notNullable().defaultTo(true);
    table.timestamp('criado_em', { useTz: true, precision: 6 }).notNullable();
    table.timestamp('atualizado_em', { useTz: true, precision: 6 }).notNullable();
    table.bigInteger('versao').notNullable().defaultTo(0);

    table.foreign('empresa_id', 'fk_fornecedor_empresa').references('id').inTable('empresa');
    table.unique(['empresa_id', 'documento'], { indexName: 'uk_fornecedor_empresa_documento' });
    table.index(['empresa_id', 'nome'], 'idx_fornecedor_empresa_nome');
    table.index(['empresa_id', 'ativo'], 'idx_fornecedor_empresa_ativo');
  });
}

export async function down(knex) {
  await knex.schema.dropTable('fornecedor');
}
