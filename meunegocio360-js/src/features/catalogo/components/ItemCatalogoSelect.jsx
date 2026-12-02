import { formatarReais } from '../../../shared/lib/moeda.js';
import BuscaCombobox from '../../../shared/ui/BuscaCombobox.jsx';
import { itensListaQuery } from '../hooks/useBuscaItens.js';
import TipoBadge from './TipoBadge.jsx';

const TAMANHO_SUGESTOES = 10;
const TEXTOS = Object.freeze({
  nenhum: 'Nenhum item encontrado',
  um: 'item encontrado',
  varios: 'itens encontrados',
});

// Sugestão: nome, código, tipo e preço (RF-FE-005, "Seletor ItemCatalogoSelect").
const renderItem = (item) => (
  <span className="d-flex flex-wrap align-items-center gap-2">
    <span className="fw-semibold">{item.nome}</span>
    {item.codigo && <small>{item.codigo}</small>}
    <TipoBadge tipo={item.tipo} />
    <small className="ms-auto">{formatarReais(item.preco)}</small>
  </span>
);

const valorDoItem = (item) => ({
  id: item.id,
  nome: item.nome,
  codigo: item.codigo,
  tipo: item.tipo,
  unidade: item.unidade,
  preco: item.preco,
});

// Seletor reutilizável de item do catálogo, somente ativos, com a mesma busca da lista. A prop
// opcional `tipo` ('PRODUTO' | 'SERVICO') é repassada à API: telas de estoque DEVEM usar
// tipo="PRODUTO", para que um serviço nunca seja oferecido nelas.
// onChange recebe { id, nome, codigo, tipo, unidade, preco } ou null.
export default function ItemCatalogoSelect({ tipo, label = 'Item do catálogo', ...props }) {
  const consultaItensAtivos = (q) =>
    itensListaQuery({ q, tipo: tipo ?? '', situacao: 'ATIVO', page: 0, size: TAMANHO_SUGESTOES });

  return (
    <BuscaCombobox
      label={label}
      consultaOpcoes={consultaItensAtivos}
      textos={TEXTOS}
      renderOpcao={renderItem}
      paraValor={valorDoItem}
      placeholder="Buscar por nome ou código"
      {...props}
    />
  );
}
