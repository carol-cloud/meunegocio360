// RF-BE-007 — Tabelas transversais: registro_auditoria (append-only) e contador_numeracao.
// São reutilizadas pelos demais requisitos financeiros (RF-BE-008 a RF-BE-010).
export async function up(knex) {
  // Sem atualizado_em e versao (exceção justificada ao RNF-BE-22): a tabela nunca é alterada.
  await knex.schema.createTable('registro_auditoria', (table) => {
    table.uuid('id').notNullable().primary();
    table.uuid('empresa_id').notNullable();
    table.string('entidade', 30).notNullable();
    table.uuid('entidade_id').notNullable();
    table.string('acao', 40).notNullable();
    // NULL = "Sistema" (RF-BE-008, RN-15).
    table.uuid('usuario_id').nullable();
    table.timestamp('ocorrido_em', { useTz: true, precision: 6 }).notNullable();
    table.string('detalhe', 300).nullable();

    table
      .foreign('empresa_id', 'fk_registro_auditoria_empresa')
      .references('id')
      .inTable('empresa');
    table
      .foreign('usuario_id', 'fk_registro_auditoria_usuario')
      .references('id')
      .inTable('usuario');
    table.index(
      ['empresa_id', 'entidade', 'entidade_id', 'ocorrido_em'],
      'idx_registro_auditoria_entidade',
    );
  });

  // RN-12: o banco também recusa UPDATE e DELETE. A função é genérica (RF-BE-008 a reutiliza).
  await knex.raw(`
    CREATE FUNCTION rejeitar_alteracao() RETURNS trigger LANGUAGE plpgsql AS $$
    BEGIN
      RAISE EXCEPTION 'A tabela % aceita somente INSERT', TG_TABLE_NAME;
    END;
    $$
  `);
  await knex.raw(`
    CREATE TRIGGER tg_registro_auditoria_imutavel
      BEFORE UPDATE OR DELETE ON registro_auditoria
      FOR EACH ROW EXECUTE FUNCTION rejeitar_alteracao()
  `);

  // RN-09: um contador por empresa e tipo, incrementado por um único comando atômico.
  await knex.schema.createTable('contador_numeracao', (table) => {
    table.uuid('empresa_id').notNullable();
    table.string('tipo', 20).notNullable();
    table.integer('ultimo_numero').notNullable();

    table.primary(['empresa_id', 'tipo'], { constraintName: 'pk_contador_numeracao' });
    table
      .foreign('empresa_id', 'fk_contador_numeracao_empresa')
      .references('id')
      .inTable('empresa');
  });
}

export async function down(knex) {
  await knex.schema.dropTable('contador_numeracao');
  await knex.raw('DROP TRIGGER tg_registro_auditoria_imutavel ON registro_auditoria');
  await knex.schema.dropTable('registro_auditoria');
  await knex.raw('DROP FUNCTION rejeitar_alteracao()');
}
