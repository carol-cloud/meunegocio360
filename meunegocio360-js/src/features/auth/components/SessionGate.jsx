import { useRef } from 'react';
import Button from 'react-bootstrap/Button';
import AppFooter from '../../../shared/ui/AppFooter.jsx';
import PageLoader from '../../../shared/ui/PageLoader.jsx';
import { useAuth } from '../hooks/useAuth.js';

// Enquanto a sessão é restaurada, nada de login nem de telas protegidas (sem "flash").
// O carregamento é transitório e não tem rodapé; a tela de erro tem (RF-FE-006, "Rodapé").
export default function SessionGate({ children }) {
  const { status, tentarRestaurarNovamente } = useAuth();
  const mainRef = useRef(null);

  if (status === 'carregando') return <PageLoader mensagem="Verificando sua sessão…" />;

  if (status === 'erro') {
    return (
      <div className="d-flex flex-column min-vh-100">
        <main
          id="conteudo-principal"
          ref={mainRef}
          tabIndex={-1}
          className="container flex-grow-1 py-5 text-center mn-conteudo"
        >
          <title>Erro de conexão | MeuNegócio360</title>
          <h1>Não foi possível conectar</h1>
          <p role="alert">Verifique sua conexão e tente novamente.</p>
          <Button variant="primary" onClick={() => tentarRestaurarNovamente()}>
            Tentar novamente
          </Button>
        </main>
        <AppFooter onVoltarAoTopo={() => mainRef.current?.focus({ preventScroll: true })} />
      </div>
    );
  }

  return children;
}
