import path from 'node:path';
import { fileURLToPath } from 'node:url';
import knexFactory from 'knex';
import pg from 'pg';

const raizDoServico = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');

// RF-BE-007: DATE chega como string AAAA-MM-DD. Por padrão, o pg criaria um Date à meia-noite do
// fuso do processo, o que troca o dia ao serializar em UTC.
pg.types.setTypeParser(pg.types.builtins.DATE, (valor) => valor);

// Configuração única do Knex, usada pela aplicação e pelo knexfile.js (CLI de migrations/seeds).
export function configuracaoKnex(config) {
  return {
    client: 'pg',
    connection: {
      host: config.db.host,
      port: config.db.port,
      database: config.db.database,
      user: config.db.user,
      password: config.db.password,
      // RNF-BE-22: datas sempre em UTC (fuso da sessão fixado na conexão; colunas timestamptz).
      options: '-c TimeZone=UTC',
    },
    pool: { min: 0, max: 10 },
    migrations: {
      directory: path.join(raizDoServico, 'db/migrations'),
      extension: 'js',
      loadExtensions: ['.js'],
    },
    seeds: {
      directory: path.join(raizDoServico, 'db/seeds'),
      loadExtensions: ['.js'],
    },
  };
}

export function criarKnex(config) {
  return knexFactory(configuracaoKnex(config));
}

// Permite que os casos de uso abram transações sem conhecer o Knex (RNF-BE-03, RNF-BE-04).
export function criarExecutorDeTransacao(knex) {
  return (trabalho) => knex.transaction(trabalho);
}
