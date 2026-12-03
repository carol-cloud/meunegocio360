// RF-BE-005 — Modelo de dados: categoria e item_catalogo, sempre vinculados a uma empresa (RNF-096).
export async function up(knex) {
  await knex.schema.createTable('categoria', (table) => {
    table.uuid('id').notNullable().primary();
    table.uuid('empresa_id').notNullable();
    // RN-06: a collation sem_acento torna a unicidade do nome insensível a acentos e maiúsculas.
    table.specificType('nome', 'VARCHAR(80) COLLATE sem_acento').notNullable();
    table.boolean('ativo').notNullable().defaultTo(true);
    table.timestamp('criado_em', { useTz: true, precision: 6 }).notNullable();
    table.timestamp('atualizado_em', { useTz: true, precision: 6 }).notNullable();
    table.bigInteger('versao').notNullable().defaultTo(0);

    table.foreign('empresa_id', 'fk_categoria_empresa').references('id').inTable('empresa');
    table.unique(['empresa_id', 'nome'], { indexName: 'uk_categoria_empresa_nome' });
  });

  await knex.schema.createTable('item_catalogo', (table) => {
    table.uuid('id').notNullable().primary();
    table.uuid('empresa_id').notNullable();
    table.uuid('categoria_id').nullable();
    table.string('tipo', 10).notNullable().checkIn(['PRODUTO', 'SERVICO'], 'ck_item_catalogo_tipo');
    // RN-10: busca por código sem distinguir maiúsculas e acentos.
    table.specificType('codigo', 'VARCHAR(40) COLLATE sem_acento').nullable();
    table.specificType('nome', 'VARCHAR(150) COLLATE sem_acento').notNullable();
    table.string('descricao', 500).nullable();
    table.string('unidade', 6).notNullable();
    // RN-03: CHECK (preco >= 0). Não usar .checkPositive(), que gera "> 0" e barraria o preço zero.
    table.decimal('preco', 12, 2).notNullable();
    table.check('?? >= 0', ['preco'], 'ck_item_catalogo_preco');
    // RN-07: existe no banco, mas não é exposto na API nesta fase (uso futuro de Suprimentos).
    table.decimal('estoque_minimo', 15, 3).notNullable().defaultTo(0);
    table.check('?? >= 0', ['estoque_minimo'], 'ck_item_catalogo_estoque_minimo');
    table.boolean('ativo').notNullable().defaultTo(true);
    table.timestamp('criado_em', { useTz: true, precision: 6 }).notNullable();
    table.timestamp('atualizado_em', { useTz: true, precision: 6 }).notNullable();
    table.bigInteger('versao').notNullable().defaultTo(0);

    table.foreign('empresa_id', 'fk_item_catalogo_empresa').references('id').inTable('empresa');
    // RN-06: sem ON DELETE CASCADE; a exclusão de categoria com itens é barrada.
    table
      .foreign('categoria_id', 'fk_item_catalogo_categoria')
      .references('id')
      .inTable('categoria');
    table.unique(['empresa_id', 'codigo'], { indexName: 'uk_item_catalogo_empresa_codigo' });
    table.index(['categoria_id'], 'idx_item_catalogo_categoria');
    table.index(['empresa_id', 'tipo', 'ativo'], 'idx_item_catalogo_empresa_tipo_ativo');
    table.index(['empresa_id', 'nome'], 'idx_item_catalogo_empresa_nome');
  });
}

export async function down(knex) {
  await knex.schema.dropTable('item_catalogo');
  await knex.schema.dropTable('categoria');
}
