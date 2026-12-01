import BuscaCombobox from '../../../shared/ui/BuscaCombobox.jsx';
import { fornecedoresListaQuery } from '../hooks/useBuscaFornecedores.js';

const TAMANHO_SUGESTOES = 10;
const TEXTOS = Object.freeze({
  nenhum: 'Nenhum fornecedor encontrado',
  um: 'fornecedor encontrado',
  varios: 'fornecedores encontrados',
});

// Somente fornecedores ativos, com a mesma busca da lista (RF-FE-004, "Seletor FornecedorSelect").
const consultaFornecedoresAtivos = (q) =>
  fornecedoresListaQuery({ q, situacao: 'ATIVO', page: 0, size: TAMANHO_SUGESTOES });

// Seletor reutilizável de fornecedor; telas futuras (compras, contas a pagar) usam este componente e nunca
// recriam a busca. Propriedades: value, onChange, invalid, disabled e label.
export default function FornecedorSelect({ label = 'Fornecedor', ...props }) {
  return (
    <BuscaCombobox
      label={label}
      consultaOpcoes={consultaFornecedoresAtivos}
      textos={TEXTOS}
      {...props}
    />
  );
}
