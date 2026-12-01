import BuscaCombobox from '../../../shared/ui/BuscaCombobox.jsx';
import { clientesListaQuery } from '../hooks/useBuscaClientes.js';

const TAMANHO_SUGESTOES = 10;
const TEXTOS = Object.freeze({
  nenhum: 'Nenhum cliente encontrado',
  um: 'cliente encontrado',
  varios: 'clientes encontrados',
});

// Somente clientes ativos, com a mesma busca da lista (RF-FE-003, "Seletor ClienteSelect").
const consultaClientesAtivos = (q) =>
  clientesListaQuery({ q, situacao: 'ATIVO', page: 0, size: TAMANHO_SUGESTOES });

// Seletor reutilizável de cliente; telas futuras (vendas, OS) usam este componente e nunca
// recriam a busca. Propriedades: value, onChange, invalid, disabled e label.
export default function ClienteSelect({ label = 'Cliente', ...props }) {
  return (
    <BuscaCombobox
      label={label}
      consultaOpcoes={consultaClientesAtivos}
      textos={TEXTOS}
      {...props}
    />
  );
}
