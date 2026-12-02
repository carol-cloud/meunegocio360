import Badge from 'react-bootstrap/Badge';
import { ROTULOS_TIPO, TIPOS_ITEM } from '../schemas.js';

// Selo do tipo do item: o tipo é dito em texto ("Produto"/"Serviço"), não só pela cor (RNF-060).
export default function TipoBadge({ tipo }) {
  return (
    <Badge
      bg={tipo === TIPOS_ITEM.PRODUTO ? 'dark' : 'light'}
      text={tipo === TIPOS_ITEM.PRODUTO ? undefined : 'dark'}
      className="border border-dark"
    >
      {ROTULOS_TIPO[tipo] ?? tipo}
    </Badge>
  );
}
