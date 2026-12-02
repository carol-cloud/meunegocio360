import { useState } from 'react';
import Card from 'react-bootstrap/Card';
import { formatarReais } from '../../../shared/lib/moeda.js';
import ItemCatalogoSelect from '../components/ItemCatalogoSelect.jsx';

function Selecionado({ item }) {
  return (
    <p className="mb-0" aria-live="polite">
      {item
        ? `Selecionado: ${item.nome} (${formatarReais(item.preco)})`
        : 'Nenhum item selecionado.'}
    </p>
  );
}

// Rota de apoio /dev/item-select (RF-FE-005): verifica o seletor com e sem o filtro de tipo
// enquanto nenhuma tela o consome. Registrada somente em desenvolvimento (import.meta.env.DEV).
export default function ItemSelectDemoPage() {
  const [item, setItem] = useState(null);
  const [produto, setProduto] = useState(null);

  return (
    <div className="py-4">
      <title>ItemCatalogoSelect (desenvolvimento) | MeuNegócio360</title>
      <h1 className="mb-3">ItemCatalogoSelect</h1>
      <p className="text-body-secondary">
        Página de apoio, disponível só em desenvolvimento. Busque por nome ou código (somente itens
        ativos).
      </p>
      <Card className="mb-3">
        <Card.Body className="p-4">
          <h2 className="h5">Sem filtro de tipo</h2>
          <ItemCatalogoSelect value={item} onChange={setItem} label="Produto ou serviço" />
          <Selecionado item={item} />
        </Card.Body>
      </Card>
      <Card>
        <Card.Body className="p-4">
          <h2 className="h5">Com tipo="PRODUTO" (telas de estoque)</h2>
          <ItemCatalogoSelect
            tipo="PRODUTO"
            value={produto}
            onChange={setProduto}
            label="Produto"
          />
          <Selecionado item={produto} />
        </Card.Body>
      </Card>
    </div>
  );
}
