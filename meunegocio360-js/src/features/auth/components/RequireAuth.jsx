import { Navigate, useLocation } from 'react-router';
import { useAuth } from '../hooks/useAuth.js';

// Guarda de rota (RNF-FE-13): apenas UX; a autorização real é do backend. Guarda a rota de origem
// (from) para voltar a ela após o login, exceto depois de um Sair explícito (RF-FE-001).
export default function RequireAuth({ children }) {
  const { status, saiu } = useAuth();
  const location = useLocation();

  if (status !== 'autenticado') {
    const from = `${location.pathname}${location.search}${location.hash}`;
    return <Navigate to="/login" replace state={saiu ? undefined : { from }} />;
  }
  return children;
}
