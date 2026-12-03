# ADR 0002 — Banco de dados PostgreSQL 18 no Núcleo

| | |
| --- | --- |
| **Status** | Aceito |
| **Data** | 03/12/2026 |
| **Substitui** | A parte de banco de dados do [ADR 0001](./0001-backend-em-nodejs.md) (MySQL 8 + `mysql2`) |

## Contexto

O Núcleo (`meunegocio360-back`) foi construído sobre MySQL 8, acessado com Knex + `mysql2`. O banco passa a ser o PostgreSQL 18, o que também simplifica a implantação, porque o Render oferece PostgreSQL gerenciado e não oferece MySQL. As regras de negócio, os contratos da API e os critérios de aceite continuam os mesmos.

O schema usava recursos próprios do MySQL, que precisam de um equivalente:

| MySQL | PostgreSQL 18 |
| --- | --- |
| `BINARY(16)` para UUID | tipo nativo `uuid` (`table.uuid('id')`) |
| `DATETIME(6)` + `timezone: 'Z'` na conexão | `timestamptz(6)` (`table.timestamp('x', { useTz: true, precision: 6 })`) + sessão em UTC (`options: '-c TimeZone=UTC'`) |
| *collation* `utf8mb4_0900_ai_ci` (sem acento e sem caixa) | *collation* ICU não determinística `sem_acento` (`und-u-ks-level1`), criada por migration |
| coluna gerada `ativa_unica` com índice único (uma só empresa ativa) | índice único parcial `uk_empresa_ativa_unica ON empresa (ativa) WHERE ativa` |
| `err.code === 'ER_DUP_ENTRY'` e o nome da restrição em `err.sqlMessage` | SQLSTATE `err.code === '23505'` e o nome em `err.constraint` |
| `ER_ROW_IS_REFERENCED_2` / `ER_NO_REFERENCED_ROW_2` | SQLSTATE `23503` (`foreign_key_violation`) e `err.constraint` |
| `ER_CHECK_CONSTRAINT_VIOLATED` | SQLSTATE `23514` (`check_violation`) e `err.constraint` |
| `ALTER TABLE ... DROP CHECK` | `ALTER TABLE ... DROP CONSTRAINT` |

## Decisão

- **Banco:** PostgreSQL 18, um banco por serviço. Ambiente local com a imagem `postgres:18` no `compose.yaml`.
- **Driver:** `pg` (no lugar de `mysql2`), com o Knex 3 (`client: 'pg'`).
- **IDs:** coluna `uuid` nativa. Os helpers de `src/shared/db/uuid.js` mantêm os nomes `uuidParaBinario` / `binarioParaUuid` por compatibilidade, mas apenas validam e normalizam a string.
- **Busca sem acento e sem caixa:** colunas pesquisáveis declaradas com `table.specificType('nome', 'VARCHAR(150) COLLATE sem_acento')`. O Knex 3 **ignora** `.collate()` no PostgreSQL. A partir da versão 18, o PostgreSQL aceita `LIKE` em *collations* não determinísticas, o que permite manter a busca `like` dos repositórios.
- **Bloqueio pessimista com `LEFT JOIN`:** o PostgreSQL não aceita `FOR UPDATE` no lado anulável de uma junção externa. Nesse caso, a consulta trava apenas a tabela principal (`.forUpdate('item_catalogo')`, que gera `FOR UPDATE OF`).
- **Migrations:** como a troca de banco parte de um banco vazio, as migrations existentes foram reescritas para o PostgreSQL, em vez de receber migrations de conversão. Essa é uma exceção única à RNF-BE-20, válida porque nenhum banco PostgreSQL tinha aplicado essas migrations. Daqui em diante, a RNF-BE-20 volta a valer integralmente.

## Alternativas consideradas

- **`bytea` para os IDs:** é o equivalente direto do `BINARY(16)` e não mudaria o `uuid.js`, mas não garante 16 bytes e deixa os IDs ilegíveis no `psql`.
- **Extensão `unaccent` + `ILIKE`:** exigiria funções nas consultas (e índices de expressão) em todos os repositórios. Já a unicidade sem acento (RN-06 do RF-BE-005) dependeria de índices sobre `unaccent(lower(nome))`. A *collation* não determinística mantém a regra no tipo da coluna, como no MySQL.
- **Tipo `citext`:** ignora caixa, mas não acentos.

## Consequências

- Dados do MySQL local não são migrados: o banco PostgreSQL começa vazio (`npm run migrate` e `npm run seed`).
- Quem já tem um `.env` precisa trocar `DB_PORT` para `5432` e pode remover `MYSQL_ROOT_PASSWORD`. O volume local passa a ser `core-db-pgdata`.
- Na fase de testes, os testes de integração usam `@testcontainers/postgresql` (RNF-BE-25).
- Os valores `NUMERIC` e `BIGINT` continuam chegando do driver como *string*. O preço segue sem `Number` (RNF-033), e `versao` e as contagens já passam por `Number`.
