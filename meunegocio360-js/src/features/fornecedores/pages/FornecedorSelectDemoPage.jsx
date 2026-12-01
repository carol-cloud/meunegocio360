import { useState } from 'react';
import Card from 'react-bootstrap/Card';
import { formatarDocumento } from '../../../shared/lib/documentos.js';
import FornecedorSelect from '../components/FornecedorSelect.jsx';

// Rota de apoio /dev/fornecedor-select (RF-FE-004): verifica o seletor enquanto nenhuma tela o
// consome. Registrada somente em desenvolvimento (import.meta.env.DEV).
export default function FornecedorSelectDemoPage() {
  const [fornecedor, setFornecedor] = useState(null);

  return (
    <div className="py-4">
      <title>FornecedorSelect (desenvolvimento) | MeuNegócio360</title>
      <h1 className="mb-3">FornecedorSelect</h1>
      <p className="text-body-secondary">
        Página de apoio, disponível só em desenvolvimento. Busque por nome ou documento (somente
        fornecedores ativos).
      </p>
      <Card>
        <Card.Body className="p-4">
          <FornecedorSelect value={fornecedor} onChange={setFornecedor} label="Fornecedor" />
          <p className="mb-0" aria-live="polite">
            {fornecedor
              ? `Selecionado: ${fornecedor.nome} (${formatarDocumento(fornecedor.documento)})`
              : 'Nenhum fornecedor selecionado.'}
          </p>
        </Card.Body>
      </Card>
    </div>
  );
}
