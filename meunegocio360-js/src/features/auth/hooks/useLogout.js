import { useMutation } from '@tanstack/react-query';
import { useNavigate } from 'react-router';
import { authApi } from '../api/auth-api.js';
import { useAuth } from './useAuth.js';

// Logout: a falha da chamada é ignorada; a sessão local é sempre descartada (ciclo de vida, item 5).
// Usa sair(), e não encerrarSessao(): o próximo login vai para "/" (RF-FE-001, "Novo login após Sair").
export function useLogout() {
  const { sair } = useAuth();
  const navigate = useNavigate();
  return useMutation({
    mutationFn: () => authApi.logout().catch(() => null),
    onSettled: () => {
      sair();
      navigate('/login', { replace: true });
    },
  });
}
