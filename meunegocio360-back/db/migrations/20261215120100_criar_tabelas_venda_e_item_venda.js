// RF-BE-007 — Modelo de dados: venda e item_venda, sempre vinculadas a uma empresa (RNF-096).
export async function up(knex) {
  await knex.schema.createTable('venda', (table) => {
    table.uuid('id').notNullable().primary();
    table.uuid('empresa_id').notNullable();
    table.uuid('cliente_id').notNullable();
    // RN-09: nulo até a confirmação; o índice único aceita vários NULL.
    table.integer('numero').nullable();
    table
      .string('status', 10)
      .notNullable()
      .checkIn(['RASCUNHO', 'CONFIRMADA', 'CANCELADA'], 'ck_venda_status');
    table.date('data_venda').notNullable();
    table.string('observacao', 500).nullable();
    table.decimal('total', 12, 2).notNullable().defaultTo(0);
    table.check('?? >= 0', ['total'], 'ck_venda_total');
    table.timestamp('confirmada_em', { useTz: true, precision: 6 }).nullable();
    table.uuid('confirmada_por').nullable();
    table.timestamp('cancelada_em', { useTz: true, precision: 6 }).nullable();
    table.uuid('cancelada_por').nullable();
    table.string('motivo_cancelamento', 300).nullable();
    table.timestamp('criado_em', { useTz: true, precision: 6 }).notNullable();
    table.timestamp('atualizado_em', { useTz: true, precision: 6 }).notNullable();
    table.bigInteger('versao').notNullable().defaultTo(0);

    // Coerência entre o status e os dados da transição (RN-06, RN-07, RN-10).
    table.check(
      "status = 'RASCUNHO' OR (numero IS NOT NULL AND confirmada_em IS NOT NULL)",
      [],
      'ck_venda_confirmacao',
    );
    table.check(
      "status <> 'CANCELADA' OR (cancelada_em IS NOT NULL AND cancelada_por IS NOT NULL AND motivo_cancelamento IS NOT NULL)",
      [],
      'ck_venda_cancelamento',
    );

    table.foreign('empresa_id', 'fk_venda_empresa').references('id').inTable('empresa');
    table.foreign('cliente_id', 'fk_venda_cliente').references('id').inTable('cliente');
    table.foreign('confirmada_por', 'fk_venda_confirmada_por').references('id').inTable('usuario');
    table.foreign('cancelada_por', 'fk_venda_cancelada_por').references('id').inTable('usuario');
    table.unique(['empresa_id', 'numero'], { indexName: 'uk_venda_empresa_numero' });
    table.index(['cliente_id'], 'idx_venda_cliente');
    table.index(['empresa_id', 'status', 'data_venda'], 'idx_venda_empresa_status_data');
    table.index(['empresa_id', 'cliente_id'], 'idx_venda_empresa_cliente');
    table.index(['empresa_id', 'data_venda'], 'idx_venda_empresa_data');
  });

  await knex.schema.createTable('item_venda', (table) => {
    table.uuid('id').notNullable().primary();
    table.uuid('empresa_id').notNullable();
    table.uuid('venda_id').notNullable();
    table.uuid('item_catalogo_id').notNullable();
    table.smallint('ordem').notNullable();
    // RN-05: snapshot do catálogo no momento da inclusão.
    table.string('codigo', 40).nullable();
    table.string('nome', 150).notNullable();
    table.string('tipo', 10).notNullable();
    table.string('unidade', 6).notNullable();
    table.decimal('quantidade', 9, 3).notNullable();
    table.check('?? > 0', ['quantidade'], 'ck_item_venda_quantidade');
    table.decimal('preco_unitario', 12, 2).notNullable();
    table.check('?? >= 0', ['preco_unitario'], 'ck_item_venda_preco_unitario');
    table.decimal('total', 12, 2).notNullable();
    table.check('?? >= 0', ['total'], 'ck_item_venda_total');
    table.timestamp('criado_em', { useTz: true, precision: 6 }).notNullable();
    table.timestamp('atualizado_em', { useTz: true, precision: 6 }).notNullable();
    table.bigInteger('versao').notNullable().defaultTo(0);

    table.foreign('empresa_id', 'fk_item_venda_empresa').references('id').inTable('empresa');
    // ON DELETE CASCADE: a aplicação só exclui rascunhos (RN-06).
    table
      .foreign('venda_id', 'fk_item_venda_venda')
      .references('id')
      .inTable('venda')
      .onDelete('CASCADE');
    table
      .foreign('item_catalogo_id', 'fk_item_venda_item_catalogo')
      .references('id')
      .inTable('item_catalogo');
    table.index(['venda_id', 'ordem'], 'idx_item_venda_venda');
    table.index(['item_catalogo_id'], 'idx_item_venda_item_catalogo');
  });
}

export async function down(knex) {
  await knex.schema.dropTable('item_venda');
  await knex.schema.dropTable('venda');
}
