// Chaves do TanStack Query da feature (RNF-FE-04). Invalidar CATALOGO_KEY atualiza itens e
// categorias de uma vez: renomear ou inativar uma categoria reflete no filtro, no formulário e
// na lista de itens (RF-FE-005, "Pontos de atenção").
export const CATALOGO_KEY = ['catalogo'];
export const itensListaKey = (params) => [...CATALOGO_KEY, 'itens', 'lista', params];
export const itemKey = (id) => [...CATALOGO_KEY, 'itens', 'detalhe', id];
export const categoriasListaKey = (params) => [...CATALOGO_KEY, 'categorias', 'lista', params];
