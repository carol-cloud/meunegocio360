import Badge from 'react-bootstrap/Badge';
import { ROTULOS_STATUS } from '../schemas.js';

const CORES = Object.freeze({ RASCUNHO: 'secondary', CONFIRMADA: 'success', CANCELADA: 'danger' });

// Selo de status da venda: dito em texto, não só pela cor (RNF-060).
export default function StatusVendaBadge({ status }) {
  return <Badge bg={CORES[status]}>{ROTULOS_STATUS[status] ?? status}</Badge>;
}
