# RF-BE-007 — Registro de vendas

> **Branch:** `feat/rf-be-007-vendas`  
> **Funcionalidade:** F07 — Registro de Vendas (F06 na especificação original)  
> **Serviço:** Núcleo (`meunegocio360-back`).  
> **Depende de:** [RF-BE-002](./RF-BE-002.md) (empresa ativa e perfis), [RF-BE-003](./RF-BE-003.md) (clientes) e [RF-BE-005](./RF-BE-005.md) (catálogo de produtos e serviços).  
> **Consumido por:** [RF-FE-007](../frontend/RF-FE-007.md); [RF-BE-008](./RF-BE-008.md) (que gera as contas a receber ao confirmar a venda) e [RF-BE-011](./RF-BE-011.md) (faturamento do dashboard).

## História de usuário

Como **operador comercial**, quero **lançar uma venda com um ou mais itens (produtos e/ou serviços), ver o total calculado automaticamente, confirmá-la e, se necessário, cancelá-la sem perder o histórico**, para **registrar o faturamento e disparar a cobrança ao cliente**.

## Atores e precondições

- **Atores:** `ADMIN` e `OPERADOR_COMERCIAL`.
- **Precondições:** empresa ativa ([RF-BE-002](./RF-BE-002.md)), ao menos um **cliente ativo** e ao menos um **item de catálogo ativo** cadastrados. Sem empresa ativa, a criação retorna `422` `COMPANY_NOT_ACTIVE` (RNF-096).

## Escopo

**Dentro do escopo (obrigatório):**

- Tabelas e API de **venda** e de **itens da venda**: rascunho (criar, editar, excluir), confirmação, cancelamento, consulta e listagem com filtros.
- **Cálculo do total** no servidor (soma de quantidade × preço de cada item).
- **Máquina de estados** `RASCUNHO → CONFIRMADA → CANCELADA` com **auditoria** de quem e quando.
- **Parcelamento** informado na confirmação (número de parcelas e primeiro vencimento), repassado à geração das contas a receber.
- Tabelas e componentes **transversais** introduzidos aqui e reutilizados pelos demais requisitos financeiros: `registro_auditoria` (trilha append-only) e `contador_numeracao` (numeração sequencial por empresa).
- Pontos de extensão: a feature `venda` **fornece** os verificadores de vínculo de cliente (`verificadoresDeVinculo`, [RF-BE-003](./RF-BE-003.md), RN-06) e de item (`verificadoresDeVinculoItem`, [RF-BE-005](./RF-BE-005.md), RN-09), e **define** a porta `contasReceberDaVenda` (gerar, cancelar e resumir as contas a receber da venda), implementada por [RF-BE-008](./RF-BE-008.md).

**Fora do escopo:** desconto, frete, impostos e nota fiscal; estoque (baixa de produtos); edição de venda confirmada; devolução parcial; vendedor/comissão; formas de pagamento (a cobrança é tratada em [RF-BE-008](./RF-BE-008.md)); ordens de serviço.

## Dependências introduzidas

Nenhuma biblioteca nova (RNF-015). Reutiliza `express`, `knex`, `pg`, `zod` e `swagger-jsdoc`, já presentes no `package.json`.

- **Cálculos:** o JavaScript não tem decimal exato nativo. Os cálculos usam **inteiros em `BigInt`** (centavos e milésimos), nunca `Number`/`parseFloat` (RNF-033). NÃO acrescente `decimal.js`, `big.js` ou similar.
- **Datas:** `date-fns`, `dayjs` e `luxon` também NÃO entram. `Intl.DateTimeFormat` resolve o fuso, e a aritmética de dias e meses é feita com `Date.UTC` sobre `AAAA-MM-DD`. `Temporal` não está disponível no Node.js 24 sem *flag*.

## Estrutura no código

| Onde | O quê |
| --- | --- |
| `src/venda/api/` | `routes.js` (`exigirPerfil(PERFIS.ADMIN, PERFIS.OPERADOR_COMERCIAL)` em todas as rotas, anotações `@openapi`), `controller.js`, `schemas.js` (Zod), `mappers.js` (`toVendaResponse`, `toVendaResumoResponse`). |
| `src/venda/application/` | Casos de uso (listar, consultar, criar, editar, excluir, confirmar, cancelar) e `erros.js` (`SALE_*`, `CUSTOMER_INVALID`, `ITEM_INVALID`). |
| `src/venda/domain/` | Funções puras: cálculo dos totais (RN-04), transições de status (RN-06) e divisão em parcelas (RN-08). |
| `src/venda/infra/venda-repository.js` | Knex, sempre por `empresa_id`; tradução de erros do `pg` pelo SQLSTATE (RNF-BE-15). |
| `src/venda/index.js` | `criarModuloVenda({ knex, clock, obterEmpresaAtiva, consultaClientes, consultaItens, consultaUsuarios, auditoria, numeracao, contasReceberDaVenda })`. Devolve o `router` e as funções públicas `clientePossuiVenda`, `itemPossuiVenda` e `buscarResumos`. |
| `src/shared/auditoria/` | `criarAuditoria({ knex })`, com `registrar({ empresaId, entidade, entidadeId, acao, usuarioId, detalhe, agora }, trx)` e `listar({ empresaId, entidade, entidadeId }, trx)`. Sem métodos de alteração ou exclusão. |
| `src/shared/numeracao/` | `criarNumeracao({ knex })`, com `proximo({ empresaId, tipo }, trx)` (RN-09). O `trx` é obrigatório. |
| `src/shared/decimal.js` | Conversão decimal em *string* ↔ `BigInt` (`paraCentavos`, `paraMilesimos`, `deCentavos`) e divisão inteira com *half-up*. |
| `src/shared/datas.js` | `hojeNoFuso(agora, fusoHorario)`, `somarDias` e `somarMeses` (com ajuste ao último dia do mês), sobre *strings* `AAAA-MM-DD`. |
| `src/shared/db/knex.js` | Registra o *parser* de `DATE` (ver "Modelo de dados"). |
| `src/shared/validation/paginacao.js` | O `sort` passa a aceitar direção (`campo,asc` e `campo,desc`), mantendo `campo` sozinho como crescente, para não mudar as listagens existentes. |
| `src/empresa/index.js` | Passa a exportar também `obterEmpresaAtiva(trx)`, que devolve `{ id, fusoHorario }` (ou lança `COMPANY_NOT_ACTIVE`). A `obterEmpresaAtivaId` continua igual. |
| `src/cliente/index.js`, `src/catalogo/index.js`, `src/auth/index.js` | Passam a exportar **consultas somente leitura** para as outras features (RNF-BE-05): `consultaClientes` (`buscarAtivo`, `buscarResumos(ids)`, `buscarIdsPorNome(q)`), `consultaItens` (`buscarAtivos(ids)`) e `consultaUsuarios` (`buscarNomes(ids)`). |
| `src/app.js` | Compõe tudo (ver abaixo). |

**Composição em `app.js`.** `venda` depende de `cliente` (consultas), e `cliente` precisa do verificador de `venda`. Para não criar dependência circular entre módulos, o verificador é injetado como função que só resolve `venda` quando é chamada:

```js
const cliente = criarModuloCliente({
  // ...
  verificadoresDeVinculo: [(contexto) => venda.clientePossuiVenda(contexto)],
});
// ... catalogo: verificadoresDeVinculoItem: [(contexto) => venda.itemPossuiVenda(contexto)]
const venda = criarModuloVenda({ /* ... */ contasReceberDaVenda: [] }); // RF-BE-008 acrescenta a sua
```

## Premissas assumidas

Pontos que a especificação original deixa em aberto, resolvidos aqui para que o requisito seja verificável:

- **Rascunho:** pode ser salvo sem itens; só a **confirmação** exige itens (critério de aceite da especificação). Rascunhos podem ser editados e **excluídos** (não geram histórico nem número).
- **Número da venda:** atribuído **na confirmação** (sequencial por empresa, sem lacunas entre vendas confirmadas e canceladas).
- **Preço do item:** inicia com o preço do catálogo e PODE ser ajustado na venda (vira desconto implícito); o valor praticado é guardado na venda e não muda se o catálogo mudar.
- **Datas de negócio** (`dataVenda`, vencimentos) trafegam como `AAAA-MM-DD` (sem hora), interpretadas no fuso horário da empresa ([RF-BE-002](./RF-BE-002.md), RN-05); instantes (`criadoEm`, `confirmadaEm`…) seguem RNF-033 (ISO 8601 UTC).
- **Cancelamento** é permitido somente a partir de `CONFIRMADA`.

## Regras de negócio

| ID | Regra | Como implementar em Node |
| --- | --- | --- |
| RN-01 | Toda venda e todo item de venda pertencem à empresa ativa (`empresa_id`, RNF-096), resolvida no servidor. | `obterEmpresaAtiva(trx)` injetado. *Schemas* com `z.strictObject`: `empresaId`, `total` ou `status` no corpo são rejeitados com `400`. |
| RN-02 | `clienteId` é obrigatório e DEVE ser um cliente **ativo** da empresa (`422` `CUSTOMER_INVALID`). Cada `itemCatalogoId` DEVE ser um item **ativo** da empresa (`422` `ITEM_INVALID`, com o índice da linha em `errors[]`). A mesma validação é refeita na **confirmação**. | `consultaClientes.buscarAtivo` e `consultaItens.buscarAtivos(ids)` (uma consulta para todos os itens, sem N+1). O erro do item usa `errors: [{ field: 'itens.0.itemCatalogoId', message }]`, o mesmo formato de caminho do `ZodError`. |
| RN-03 | Uma venda tem de 0 a 100 itens (linhas). `quantidade` é obrigatória, **maior que zero**, com até 3 casas decimais e no máximo `999999.999` (serviços aceitam horas fracionadas). `precoUnitario` é opcional na entrada (padrão: preço atual do item no catálogo), **maior ou igual a zero**, até 2 casas e no máximo `9999999999.99`. A mesma linha de catálogo PODE aparecer mais de uma vez. | `itens: z.array(...).max(100)`. `quantidade`: `z.string().regex(/^\d{1,6}(\.\d{1,3})?$/)`, com `.refine` que recusa zero. `precoUnitario`: o mesmo *regex* do `preco` de [RF-BE-005](./RF-BE-005.md#regras-de-negócio), opcional. |
| RN-04 | **Cálculo (somente no servidor):** `totalItem = quantidade × precoUnitario`, arredondado a 2 casas com *half-up* (metade para cima); `total da venda = Σ totalItem`. O cliente NUNCA envia totais. Exemplo: `2.500 × 89.90 = 224.75`; `1.500 × 0.05 = 0.075 → 0.08`. Se um `totalItem` ou o `total` exceder `9999999999.99`, retorna `422` `SALE_TOTAL_LIMIT_EXCEEDED`. | Função pura com `BigInt`: milésimos × centavos dá milésimos de centavo, e `(produto + 500n) / 1000n` aplica o *half-up*. O limite é comparado em centavos, e `deCentavos` gera a *string*. |
| RN-05 | **Snapshot:** ao incluir o item, a venda guarda `codigo`, `nome`, `tipo`, `unidade` e `precoUnitario` do momento. Alterações ou inativação posteriores do catálogo NÃO alteram vendas existentes. | O caso de uso copia os campos do retorno de `consultaItens` para `item_venda`. A consulta da venda lê só `item_venda`, sem `join` com `item_catalogo`. |
| RN-06 | **Status e transições:** `RASCUNHO → CONFIRMADA` (confirmação) e `CONFIRMADA → CANCELADA` (cancelamento). Qualquer outra transição, e qualquer edição, exclusão ou confirmação fora do status permitido, retorna `422` `SALE_INVALID_STATUS`. `CANCELADA` é estado final. | Mapa de transições congelado (`Object.freeze`) em `domain/`. O caso de uso lê o status e lança `SALE_INVALID_STATUS` antes de gravar. |
| RN-07 | **Confirmação** exige: ao menos **1 item** (`422` `SALE_WITHOUT_ITEMS`), `total` **maior que zero** (`422` `SALE_TOTAL_ZERO`, pois a conta a receber exige valor positivo) e cliente e itens ainda ativos (RN-02). Em **uma única transação** (RNF-BE-04): atribui o `numero` (RN-09), grava `confirmadaEm` e `confirmadaPor`, registra a auditoria e chama `contasReceberDaVenda` (RN-08). Se qualquer etapa falhar, nada é gravado. | Um único `transacao(async (trx) => { ... })`, com o `trx` repassado a todas as chamadas. Qualquer exceção faz o Knex executar `ROLLBACK`, inclusive do contador. |
| RN-08 | **Contas a receber:** a confirmação gera **ao menos uma** conta a receber ([RF-BE-008](./RF-BE-008.md)). Corpo da confirmação: `parcelas` (1 a 12; padrão 1) e `primeiroVencimento` (padrão `dataVenda`; NÃO pode ser anterior à `dataVenda`). Cada parcela vence no mesmo dia do mês seguinte à anterior (último dia do mês quando o dia não existir). O valor de cada parcela é `total ÷ parcelas` truncado em centavos e a **última parcela absorve a diferença**, de modo que a soma das parcelas é exatamente o total. A porta `contasReceberDaVenda` é uma lista de implementações injetadas, como em [RF-BE-003 (RN-06)](./RF-BE-003.md#regras-de-negócio); [RF-BE-008](./RF-BE-008.md) registra a sua e passa a **exigir** que ao menos uma conta tenha sido gerada (senão a confirmação é desfeita). Antes de [RF-BE-008](./RF-BE-008.md) não há implementação e o critério "gera conta a receber" fica pendente de verificação. | Cada implementação é um objeto `{ gerar, cancelar, resumir }` com funções `async` que recebem `{ ..., trx }`. Parcelas em centavos: `total / n` (a divisão de `BigInt` trunca), e a última recebe `total - base * (n - 1n)`. Os vencimentos são calculados **a partir do primeiro** (`somarMeses(primeiro, i)`), para que 31/01 gere 28/02 e depois 31/03. `primeiroVencimento` anterior à `dataVenda` é verificado no caso de uso e vira `400` `VALIDATION_ERROR`. |
| RN-09 | **Numeração:** o `numero` é inteiro sequencial **por empresa**, atribuído na confirmação por incremento atômico em `contador_numeracao` (sem leitura-e-soma em memória) e único por empresa. Rascunhos têm `numero` nulo. O número nunca é reutilizado. | `numeracao.proximo({ empresaId, tipo: 'VENDA' }, trx)`, com `insert().onConflict().merge().returning()` (ver "Modelo de dados"). |
| RN-10 | **Cancelamento:** exige `motivo` (5 a 300 caracteres). Altera o status para `CANCELADA`, grava `canceladaEm`, `canceladaPor` e `motivoCancelamento` e registra auditoria; **não apaga** a venda, os itens nem o histórico. Em seguida cancela, pela porta `contasReceberDaVenda`, as contas a receber da venda ainda **em aberto** (`ABERTA`/`VENCIDA`). Se existir conta **paga**, o cancelamento é negado: `422` `SALE_HAS_PAID_RECEIVABLES` (o financeiro deve estornar a baixa antes, [RF-BE-008](./RF-BE-008.md)). Tudo na mesma transação. | `motivo: z.string().trim().min(5).max(300)`. A implementação de `cancelar` lança o `AppError` `SALE_HAS_PAID_RECEIVABLES`, e a transação inteira é desfeita. |
| RN-11 | **Faturamento:** somente vendas `CONFIRMADA` compõem o faturamento. Vendas `CANCELADA` e `RASCUNHO` NUNCA o compõem, mas permanecem **consultáveis** na listagem e na consulta por id ([RF-BE-011](./RF-BE-011.md)). | `where('status', 'CONFIRMADA')` na consulta, nunca `rows.filter(...)`. |
| RN-12 | **Auditoria:** cada confirmação e cada cancelamento grava um registro **imutável** em `registro_auditoria` (entidade, id, ação, usuário, instante UTC e detalhe curto, como o motivo). O registro NUNCA contém dados pessoais do cliente (RNF-025). A consulta da venda devolve o histórico em ordem cronológica. | `auditoria.registrar({...}, trx)` com `req.usuario.id`, repassado pelo controller. O JWT **não traz o nome** do usuário: os nomes vêm de `consultaUsuarios.buscarNomes(ids)`. |
| RN-13 | **Vínculos:** a feature fornece os verificadores de vínculo de cliente e de item: cliente ou item referenciado por **qualquer venda** (inclusive rascunho, cancelada ou confirmada) NÃO pode ser excluído, apenas inativado (RNF-097; `CUSTOMER_HAS_HISTORY` e `ITEM_HAS_HISTORY`), **sem alterar o código** das features `cliente` e `catalogo`. | Funções `async ({ clienteId, empresaId, trx }) => boolean` e `async ({ itemId, empresaId, trx }) => boolean`, acrescentadas às listas em `app.js`. |
| RN-14 | **Listagem:** `q` procura por **número** (igual) ou **nome do cliente** (contém, sem distinguir maiúsculas e acentos, RNF-BE-26). A atualização, a confirmação e o cancelamento exigem `versao` (RNF-BE-28); confirmações concorrentes da mesma venda resultam em uma só confirmação (a outra recebe `409` `VERSION_CONFLICT` ou `422` `SALE_INVALID_STATUS`). | `q` só com dígitos e até `2147483647` também compara com `numero` (acima disso o PostgreSQL responde erro `22003`, que viraria `500`). O nome é resolvido por `consultaClientes.buscarIdsPorNome` e filtrado com `whereRaw('cliente_id = ANY(?::uuid[])', [ids])`. Concorrência: lê o status **sem** `FOR UPDATE` e grava com `where({ id, versao })`; se `0` linhas forem afetadas, lança `VERSION_CONFLICT`. |

## Matriz de autorização

| Operação | `ADMIN` | `OPERADOR_COMERCIAL` | `OPERADOR_FINANCEIRO` |
| --- | :---: | :---: | :---: |
| Listar, consultar, criar, editar e excluir rascunho, confirmar e cancelar | ✔ | ✔ | ✘ (`403`) |

## Contrato da API

Caminhos sob `/api/v1`, autenticados.

| Método e caminho | Descrição |
| --- | --- |
| `GET /vendas` | Listagem paginada. Parâmetros: `q`, `status` (`RASCUNHO`, `CONFIRMADA`, `CANCELADA`, `TODAS`; padrão `TODAS`), `clienteId`, `de` e `ate` (intervalo **inclusivo** de `dataVenda`), `page`, `size`, `sort` (`dataVenda`, `numero`, `total`, `criadoEm`; padrão `dataVenda,desc`). Filtros combinam entre si (E). `de` maior que `ate` retorna `400` `VALIDATION_ERROR`. |
| `POST /vendas` | Cria **rascunho**. `201` com `Location`. |
| `GET /vendas/{id}` | Consulta com itens e histórico de auditoria. `404` `SALE_NOT_FOUND`. |
| `PUT /vendas/{id}` | Edita o rascunho (cliente, data, observação e **substituição completa** dos itens), com `versao`. |
| `DELETE /vendas/{id}` | Exclui **somente rascunho** (`204`). |
| `POST /vendas/{id}/confirmacao` | Confirma. Corpo: `{ "versao": 1, "parcelas": 3, "primeiroVencimento": "2027-01-10" }`. `200` com a venda e o resumo das contas geradas. |
| `POST /vendas/{id}/cancelamento` | Cancela. Corpo: `{ "versao": 2, "motivo": "Cliente desistiu da compra" }`. `200`. |

Objeto de venda (valores como *string*, RNF-033):

```json
{
  "id": "0b6c3f4e-8d21-4a77-9c1e-5a2d7e9f1a30",
  "numero": 128,
  "status": "CONFIRMADA",
  "cliente": { "id": "6c1f0a52-3b7e-4f0e-9a3e-2f7a1d5b8c90", "nome": "Maria da Silva", "documento": "52998224725" },
  "dataVenda": "2026-12-10",
  "observacao": "Entrega na loja",
  "itens": [
    {
      "id": "c5d1b7a2-1f3e-4b6a-8c9d-0e1f2a3b4c5d",
      "itemCatalogoId": "9d3e7c10-5c2a-4a8e-8d1b-3a9f6e2b7c44",
      "codigo": "MSE-01",
      "nome": "Mouse sem fio",
      "tipo": "PRODUTO",
      "unidade": "UN",
      "quantidade": "2.500",
      "precoUnitario": "89.90",
      "total": "224.75"
    }
  ],
  "total": "224.75",
  "confirmadaEm": "2026-12-10T14:30:00Z",
  "confirmadaPor": { "id": "a1b2c3d4-0000-4000-8000-000000000001", "nome": "Carlos Operador" },
  "canceladaEm": null,
  "canceladaPor": null,
  "motivoCancelamento": null,
  "contasReceber": [
    { "id": "e7f8a9b0-1111-4222-8333-444455556666", "parcela": 1, "totalParcelas": 1, "valor": "224.75", "vencimento": "2026-12-10" }
  ],
  "historico": [
    { "acao": "VENDA_CONFIRMADA", "usuario": "Carlos Operador", "ocorridoEm": "2026-12-10T14:30:00Z", "detalhe": null }
  ],
  "criadoEm": "2026-12-10T14:20:00Z",
  "atualizadoEm": "2026-12-10T14:30:00Z",
  "versao": 2
}
```

Entrada (`POST`/`PUT`): `clienteId`, `dataVenda` (padrão: hoje no fuso da empresa), `observacao` (opcional, até 500) e `itens[]` com `itemCatalogoId`, `quantidade` e `precoUnitario` (opcional). `contasReceber` só vem preenchido quando já houver implementação de [RF-BE-008](./RF-BE-008.md) e, para o `OPERADOR_COMERCIAL`, contém apenas o resumo (nunca dados de pagamento).

### Erros (`application/problem+json`)

| Situação | Status | `code` |
| --- | --- | --- |
| Campo inválido (quantidade ≤ 0, preço negativo, mais de 100 itens, `de` > `ate`, parcelas fora de 1–12, vencimento anterior à venda) | `400` | `VALIDATION_ERROR` |
| Sem empresa ativa | `422` | `COMPANY_NOT_ACTIVE` |
| Cliente inexistente ou inativo | `422` | `CUSTOMER_INVALID` |
| Item inexistente ou inativo | `422` | `ITEM_INVALID` |
| Total de item ou da venda acima do limite | `422` | `SALE_TOTAL_LIMIT_EXCEEDED` |
| Confirmar sem itens | `422` | `SALE_WITHOUT_ITEMS` |
| Confirmar com total zero | `422` | `SALE_TOTAL_ZERO` |
| Operação incompatível com o status | `422` | `SALE_INVALID_STATUS` |
| Cancelar venda com conta a receber paga | `422` | `SALE_HAS_PAID_RECEIVABLES` |
| Venda inexistente | `404` | `SALE_NOT_FOUND` |
| `versao` desatualizada | `409` | `VERSION_CONFLICT` |
| Perfil sem permissão | `403` | `ACCESS_DENIED` |

## Modelo de dados

Migrations Knex (RNF-BE-20; nomes de restrições ilustrativos, mas DEVEM ser explícitos): `<timestamp>_criar_tabelas_auditoria_e_numeracao.js` e `<timestamp>_criar_tabelas_venda_e_item_venda.js`. O `down` remove as tabelas na ordem inversa das dependências.

> **Colunas `DATE`:** por padrão, o `pg` converte `DATE` em um `Date` do JavaScript à meia-noite do **fuso do processo**, o que troca o dia ao serializar em UTC. Este é o primeiro requisito com colunas `DATE`; por isso, `src/shared/db/knex.js` DEVE registrar `pg.types.setTypeParser(pg.types.builtins.DATE, (valor) => valor)`, que mantém a *string* `AAAA-MM-DD`. O *parser* de `NUMERIC` continua sem registro (o valor já chega como *string*, [RF-BE-005](./RF-BE-005.md#dependências-introduzidas)).

**`venda`:**

| Coluna | Tipo | Restrições |
| --- | --- | --- |
| `id` | `uuid` | PK |
| `empresa_id` | `uuid` | `NOT NULL`, FK para `empresa` (`fk_venda_empresa`) |
| `cliente_id` | `uuid` | `NOT NULL`, FK para `cliente` (`fk_venda_cliente`), indexada |
| `numero` | `INTEGER` | `NULL` até a confirmação; `UNIQUE (empresa_id, numero)` (`uk_venda_empresa_numero`; o PostgreSQL aceita vários `NULL`) |
| `status` | `VARCHAR(10)` | `NOT NULL`, `CHECK` de valores: `.checkIn(['RASCUNHO', 'CONFIRMADA', 'CANCELADA'], 'ck_venda_status')` |
| `data_venda` | `DATE` | `NOT NULL` |
| `observacao` | `VARCHAR(500)` | `NULL` |
| `total` | `NUMERIC(12,2)` | `NOT NULL`, padrão `0`, `table.check('?? >= 0', ['total'], 'ck_venda_total')` |
| `confirmada_em`, `confirmada_por` | `timestamptz(6)`, `uuid` | `NULL`; `confirmada_por` FK para `usuario` |
| `cancelada_em`, `cancelada_por`, `motivo_cancelamento` | `timestamptz(6)`, `uuid`, `VARCHAR(300)` | `NULL`; `cancelada_por` FK para `usuario` |
| `criado_em`, `atualizado_em`, `versao` | conforme RNF-BE-22 | `NOT NULL` |

`CHECK` de coerência: `status <> 'RASCUNHO'` exige `numero` e `confirmada_em`; `status = 'CANCELADA'` exige `cancelada_em`, `cancelada_por` e `motivo_cancelamento`. No Knex:

```js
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
```

Como os `CHECK`s são verificados a cada comando, `status`, `numero` e `confirmada_em` são gravados no **mesmo** `UPDATE`.

Índices: `(empresa_id, status, data_venda)`, `(empresa_id, cliente_id)` e `(empresa_id, data_venda)`.

**`item_venda`:** `id` (PK), `empresa_id` (FK `NOT NULL`), `venda_id` (FK `NOT NULL`, `ON DELETE CASCADE`: só rascunhos são excluídos), `item_catalogo_id` (FK `NOT NULL`, indexada), `ordem` `SMALLINT`, `codigo` `VARCHAR(40)` `NULL`, `nome` `VARCHAR(150)`, `tipo` `VARCHAR(10)`, `unidade` `VARCHAR(6)`, `quantidade` `NUMERIC(9,3)` com `CHECK (quantidade > 0)`, `preco_unitario` `NUMERIC(12,2)` com `CHECK (preco_unitario >= 0)`, `total` `NUMERIC(12,2)` com `CHECK (total >= 0)` e as colunas padrão (RNF-BE-22).

**`contador_numeracao`:** `empresa_id` (FK), `tipo` `VARCHAR(20)` (ex.: `VENDA`), `ultimo_numero` `INTEGER` `NOT NULL`; PK `(empresa_id, tipo)`. O incremento é um único comando atômico:

```js
const [{ ultimo_numero: numero }] = await trx('contador_numeracao')
  .insert({ empresa_id: empresaId, tipo: 'VENDA', ultimo_numero: 1 })
  .onConflict(['empresa_id', 'tipo'])
  .merge({ ultimo_numero: knex.raw('contador_numeracao.ultimo_numero + 1') })
  .returning('ultimo_numero');
```

A linha do contador fica travada até o fim da transação. Por isso as confirmações da mesma empresa são serializadas, e um `ROLLBACK` devolve o número (sem lacunas).

**`registro_auditoria`** (append-only, reutilizada por [RF-BE-008](./RF-BE-008.md), [RF-BE-009](./RF-BE-009.md) e [RF-BE-010](./RF-BE-010.md)): `id` (PK), `empresa_id` (FK), `entidade` `VARCHAR(30)` (ex.: `VENDA`), `entidade_id` `uuid`, `acao` `VARCHAR(40)`, `usuario_id` (`uuid`, FK para `usuario`; `NULL` = "Sistema", usado por [RF-BE-008](./RF-BE-008.md), RN-15), `ocorrido_em` `timestamptz(6)` `NOT NULL`, `detalhe` `VARCHAR(300)` `NULL`. Índice `(empresa_id, entidade, entidade_id, ocorrido_em)`. **Sem** `atualizado_em` e `versao` (exceção justificada ao RNF-BE-22: a tabela nunca é alterada); a aplicação não oferece `UPDATE` nem `DELETE`, e o banco DEVERIA reforçar isso com *trigger* que rejeita ambos, criado por `knex.raw` na migration:

```sql
CREATE FUNCTION rejeitar_alteracao() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'A tabela % aceita somente INSERT', TG_TABLE_NAME;
END;
$$;

CREATE TRIGGER tg_registro_auditoria_imutavel
  BEFORE UPDATE OR DELETE ON registro_auditoria
  FOR EACH ROW EXECUTE FUNCTION rejeitar_alteracao();
```

A função é genérica: [RF-BE-008](./RF-BE-008.md) a reutiliza em `movimento_caixa`. O `down` remove o *trigger* e a tabela antes da função.

## Critérios de aceite

```gherkin
Cenário: Rascunho com total calculado
  Dado que estou autenticado como OPERADOR_COMERCIAL, com cliente e itens ativos
  Quando envio POST /api/v1/vendas com 2 itens: quantidade "2.500" a "89.90" e quantidade "1" a "150.00"
  Então recebo 201 com status RASCUNHO, numero nulo, total "374.75" e itens com total "224.75" e "150.00"

Cenário: Arredondamento do total do item
  Quando envio um item com quantidade "1.500" e precoUnitario "0.05"
  Então o total do item é "0.08" e o total da venda é "0.08"

Cenário: Preço padrão vem do catálogo
  Quando envio um item sem precoUnitario
  Então o item usa o preço atual do catálogo e o preço fica gravado na venda

Cenário: Alteração do catálogo não muda venda existente
  Dado uma venda com o item "Mouse sem fio" a "89.90"
  Quando o preço do catálogo passa a "99.90" e o item é inativado
  Então a consulta da venda continua mostrando "89.90" e o nome original

Cenário: Cliente ou item inválido
  Quando envio clienteId de cliente inativo ou itemCatalogoId de item inativo
  Então recebo 422 com code CUSTOMER_INVALID ou ITEM_INVALID e, no item, o índice da linha em errors[]

Cenário: Quantidade ou preço inválidos
  Quando envio quantidade "0", "-1" ou "1.2345", ou precoUnitario "-1.00"
  Então recebo 400 com code VALIDATION_ERROR e o campo da linha correspondente

Cenário: Não é possível confirmar venda sem itens
  Dado um rascunho sem itens
  Quando envio POST /api/v1/vendas/{id}/confirmacao
  Então recebo 422 com code SALE_WITHOUT_ITEMS e a venda continua RASCUNHO

Cenário: Confirmação com total zero
  Dado um rascunho cujos itens somam "0.00"
  Quando confirmo
  Então recebo 422 com code SALE_TOTAL_ZERO

Cenário: Confirmação atribui número e audita
  Dado um rascunho com itens
  Quando confirmo com parcelas 1
  Então recebo 200 com status CONFIRMADA, numero sequencial da empresa, confirmadaEm e confirmadaPor
  E o histórico contém a ação VENDA_CONFIRMADA com o usuário e o instante

Cenário: Numeração sem repetição sob concorrência
  Dado duas confirmações simultâneas de rascunhos diferentes
  Então os números atribuídos são distintos e consecutivos

Cenário: Confirmação gera conta a receber
  Dado a implementação de RF-BE-008 registrada
  Quando confirmo uma venda de "300.00" com 3 parcelas e primeiroVencimento "2027-01-10"
  Então são geradas 3 contas a receber de "100.00" vencendo em 2027-01-10, 2027-02-10 e 2027-03-10
  E uma venda de "100.00" em 3 parcelas gera "33.33", "33.33" e "33.34"
  # Verificável de ponta a ponta após RF-BE-008; até lá, com uma implementação falsa de contasReceberDaVenda injetada na factory.

Cenário: Falha na geração desfaz a confirmação
  Dado que a geração das contas falha
  Quando confirmo a venda
  Então a venda permanece RASCUNHO, sem número e sem auditoria

Cenário: Venda confirmada é imutável
  Dado uma venda CONFIRMADA
  Quando envio PUT, DELETE ou nova confirmação
  Então recebo 422 com code SALE_INVALID_STATUS

Cenário: Exclusão de rascunho
  Quando envio DELETE de um rascunho
  Então recebo 204 e a venda deixa de existir

Cenário: Cancelamento preserva o histórico
  Dado uma venda CONFIRMADA
  Quando cancelo com motivo "Cliente desistiu da compra"
  Então recebo 200 com status CANCELADA, canceladaEm, canceladaPor e motivoCancelamento
  E a venda e seus itens continuam consultáveis por GET /api/v1/vendas e /vendas/{id}
  E o histórico contém VENDA_CONFIRMADA e VENDA_CANCELADA com usuário e instante

Cenário: Cancelamento sem motivo ou fora do status
  Quando cancelo sem motivo, ou cancelo um rascunho ou uma venda já cancelada
  Então recebo 400 VALIDATION_ERROR (sem motivo) ou 422 SALE_INVALID_STATUS

Cenário: Cancelamento cancela as contas em aberto
  Dado uma venda com 3 contas a receber em aberto
  Quando cancelo a venda
  Então as 3 contas ficam CANCELADA na mesma operação

Cenário: Cancelamento bloqueado por conta paga
  Dado uma venda com uma conta a receber paga
  Quando tento cancelar a venda
  Então recebo 422 com code SALE_HAS_PAID_RECEIVABLES e nada é alterado

Cenário: Venda cancelada não compõe o faturamento
  Dado uma venda CONFIRMADA de "100.00" e outra CANCELADA de "50.00" no mesmo período
  Então o faturamento do período calculado por RF-BE-011 é "100.00"
  E GET /api/v1/vendas?status=CANCELADA retorna a venda cancelada

Cenário: Filtros e busca da listagem
  Quando envio GET /api/v1/vendas?status=CONFIRMADA&clienteId={id}&de=2026-12-01&ate=2026-12-31&q=maria
  Então recebo somente vendas que atendem a todos os filtros, paginadas, com o intervalo inclusivo
  E q=128 encontra a venda de número 128

Cenário: Cliente e item com venda não podem ser excluídos
  Dado um cliente e um item usados em uma venda
  Quando envio DELETE /api/v1/clientes/{id} e DELETE /api/v1/itens-catalogo/{id}
  Então recebo 422 com code CUSTOMER_HAS_HISTORY e ITEM_HAS_HISTORY
  E os cadastros continuam podendo ser inativados

Cenário: Controle de versão
  Dado um rascunho com versao 0
  Quando envio PUT com versao 0 e, em seguida, novamente com versao 0
  Então o primeiro retorna 200 com versao 1 e o segundo 409 com code VERSION_CONFLICT

Cenário: Sem empresa ativa
  Dado que não existe empresa ativa
  Quando tento criar uma venda
  Então recebo 422 com code COMPANY_NOT_ACTIVE

Cenário: Perfil financeiro não acessa vendas
  Dado que estou autenticado como OPERADOR_FINANCEIRO
  Quando envio GET /api/v1/vendas
  Então recebo 403 com code ACCESS_DENIED
```

## Requisitos não funcionais com destaque neste requisito

RNF-096, RNF-097, RNF-033, RNF-025, RNF-054, RNF-BE-04, RNF-BE-05, RNF-BE-15, RNF-BE-16, RNF-BE-22, RNF-BE-23, RNF-BE-26, RNF-BE-28, RNF-BE-47.

## Testes previstos

Implementados na fase de testes (RNF-016). Até lá, os critérios de aceite são verificados manualmente na Swagger UI (`/api-docs`) e com `curl`/Insomnia.

- **Unitários** (Vitest): cálculo (RN-04, inclusive arredondamento e limites), máquina de estados (RN-06), regras de confirmação e cancelamento, divisão em parcelas e datas de vencimento (incluindo fim de mês e resíduo), com `contasReceberDaVenda`, consultas de outras features e `clock` **falsos**, passados às *factories* (RNF-BE-46).
- **HTTP** (Supertest sobre o `app`): matriz de perfis, formato dos erros, valores serializados como *string* (`typeof body.total === 'string'`).
- **Integração** (Testcontainers PostgreSQL + migrations Knex): `CHECK`s, unicidade e atomicidade de `numero` sob concorrência (`Promise.all` com duas confirmações), `ON DELETE CASCADE` só em rascunho, atomicidade confirmação + auditoria, bloqueio de exclusão de cliente e item com venda e *round-trip* de `data_venda` com o processo em outro fuso (`TZ=America/Sao_Paulo`).

## Pontos de atenção ao revisar código gerado por IA

- Total calculado no frontend e aceito do cliente; `Number()`, `parseFloat()` ou `toFixed()` em qualquer cálculo de dinheiro ou quantidade; `z.number()`/`z.coerce.number()` para valores; arredondamento no final em vez de por item; divisão de `BigInt` sem o ajuste de *half-up* (ela trunca).
- Preço do item lido do catálogo a cada consulta (a venda muda quando o catálogo muda) em vez de *snapshot*.
- Cancelamento implementado como `DELETE`/exclusão lógica sem auditoria, ou que apaga itens; auditoria gravada fora da transação.
- `numero` calculado com `MAX(numero)+1` (duplica sob concorrência) em vez de incremento atômico.
- Confirmação que não é atômica com a geração das contas, ou que aceita venda sem itens "e valida depois".
- Faturamento somando vendas `CANCELADA` ou `RASCUNHO`; filtro por status feito em memória.
- `empresa_id` aceito do cliente; `clienteId` ou `itemCatalogoId` de outra empresa aceitos; `sort` livre.
- A feature `venda` lendo tabelas de `cliente`/`catalogo` ou de contas a receber diretamente (RNF-BE-05); alteração do código das features de cliente e catálogo para "enxergar" vendas, em vez dos pontos de extensão.
- Dados pessoais do cliente copiados para `registro_auditoria` ou para logs (RNF-025).
- Consulta dentro de `knex.transaction` que **não recebe o `trx`** (roda fora da transação, em outra conexão) ou promessa sem `await` (a transação termina antes dela).
- `dataVenda` tratada com `new Date('2026-12-10')`, `toISOString().slice(0, 10)` para obter "hoje" (dá a data em UTC, não no fuso da empresa) ou coluna `DATE` lida sem o *parser* de *string*.
- `BigInt` passado a `res.json()` (lança `TypeError`): a conversão para *string* é feita no domínio ou no mapeador.
- `import` direto de `src/cliente/infra/` ou de `src/catalogo/infra/` na feature `venda`.

## Extensões opcionais (desafios)

1. Desconto por item e por venda, com limite por perfil.
2. Duplicar uma venda existente como novo rascunho.
3. Baixa automática de estoque dos produtos vendidos (serviço Suprimentos).
