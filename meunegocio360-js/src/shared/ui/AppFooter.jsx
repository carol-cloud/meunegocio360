import Button from 'react-bootstrap/Button';
import Col from 'react-bootstrap/Col';
import Container from 'react-bootstrap/Container';
import Row from 'react-bootstrap/Row';

// Rodapé estático (RF-FE-006, "Rodapé"): sem requisições, sem dados da API e sem recursos de
// terceiros (RNF-025). Não importa nada de features/ (RNF-FE-01). Cor bg-footer do tema (RNF-FE-08).
export default function AppFooter({ onVoltarAoTopo }) {
  const ano = new Date().getFullYear();

  function voltarAoTopo() {
    const reduzirMovimento = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: reduzirMovimento ? 'instant' : 'smooth' });
    onVoltarAoTopo?.();
  }

  return (
    <footer className="bg-footer text-body-secondary py-3">
      <Container>
        <Row className="align-items-center gy-2 text-center text-md-start">
          <Col xs={12} md>
            <strong className="text-body">MeuNegócio360</strong>
            <span className="d-block">Gestão simples para o seu negócio.</span>
          </Col>
          <Col
            xs={12}
            md="auto"
            className="d-flex flex-column flex-md-row align-items-center gap-1 gap-md-3"
          >
            <small>© {ano} MeuNegócio360</small>
            <Button variant="link" onClick={voltarAoTopo}>
              Voltar ao topo
            </Button>
          </Col>
        </Row>
      </Container>
    </footer>
  );
}
