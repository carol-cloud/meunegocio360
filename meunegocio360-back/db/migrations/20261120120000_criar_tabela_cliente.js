// RF-BE-003 — Modelo de dados: tabela cliente, sempre vinculada a uma empresa (RNF-096).
// RNF-BE-26: collation ICU não determinística, que compara sem distinguir maiúsculas e acentos
// (equivalente à utf8mb4_0900_ai_ci do MySQL). Também é usada por fornecedor, categoria e
// item_catalogo. O Knex ignora .collate() no PostgreSQL, por isso as colunas usam specificType.
export async function up(knex) {
  await knex.raw(
    "CREATE COLLATION IF NOT EXISTS sem_acento (provider = icu, locale = 'und-u-ks-level1', deterministic = false)",
  );
  await knex.schema.createTable('cliente', (table) => {
    table.uuid('id').notNullable().primary();
    table.uuid('empresa_id').notNullable();
    table
      .string('tipo_pessoa', 10)
      .notNullable()
      .checkIn(['FISICA', 'JURIDICA'], 'ck_cliente_tipo_pessoa');
    table.specificType('nome', 'VARCHAR(150) COLLATE sem_acento').notNullable();
    table.string('documento', 14).notNullable();
    table.string('email', 160).nullable();
    table.string('telefone', 11).nullable();
    table.boolean('ativo').notNullable().defaultTo(true);
    table.timestamp('criado_em', { useTz: true, precision: 6 }).notNullable();
    table.timestamp('atualizado_em', { useTz: true, precision: 6 }).notNullable();
    table.bigInteger('versao').notNullable().defaultTo(0);

    table.foreign('empresa_id', 'fk_cliente_empresa').references('id').inTable('empresa');
    table.unique(['empresa_id', 'documento'], { indexName: 'uk_cliente_empresa_documento' });
    table.index(['empresa_id', 'nome'], 'idx_cliente_empresa_nome');
    table.index(['empresa_id', 'ativo'], 'idx_cliente_empresa_ativo');
  });
}

export async function down(knex) {
  await knex.schema.dropTable('cliente');
  await knex.raw('DROP COLLATION IF EXISTS sem_acento');
}
