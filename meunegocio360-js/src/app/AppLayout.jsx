import { useEffect, useRef, useState } from 'react';
import Button from 'react-bootstrap/Button';
import Container from 'react-bootstrap/Container';
import Dropdown from 'react-bootstrap/Dropdown';
import Nav from 'react-bootstrap/Nav';
import Navbar from 'react-bootstrap/Navbar';
import { Link, NavLink, Outlet, useLocation } from 'react-router';
import logo from '../assets/logo-meunegocio360-branca.png';
import { useAuth, useLogout } from '../features/auth/index.js';
import { useEmpresa } from '../features/empresa/index.js';
import { PERFIS, ROTULOS_PERFIS } from '../shared/lib/perfis.js';
import AppFooter from '../shared/ui/AppFooter.jsx';
import { itensDoMenu } from './navegacao.js';

// Breakpoint lg do Bootstrap: a partir dele o menu fica expandido (RF-FE-006).
const MIDIA_LG = '(min-width: 992px)';

// Lupa em SVG inline: o projeto não tem biblioteca de ícones (RNF-015). Herda a cor do texto.
function IconePesquisar() {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 16 16"
      width="20"
      height="20"
      fill="currentColor"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M11.742 10.344a6.5 6.5 0 1 0-1.397 1.398h-.001q.044.06.098.115l3.85 3.85a1 1 0 0 0 1.415-1.414l-3.85-3.85a1 1 0 0 0-.115-.1zM12 6.5a5.5 5.5 0 1 1-11 0 5.5 5.5 0 0 1 11 0" />
    </svg>
  );
}

// Layout das rotas protegidas (RF-FE-002, refinado pelo RF-FE-006): skip link, header com a
// barra laranja (texto Preto, RNF-FE §2.2), um único main focável e o rodapé sticky (RNF-FE-24).
//
// Disposição da barra (Bootstrap order-* e mx-auto, mobile-first, RNF-FE-26):
// - abaixo de lg: [hambúrguer] [marca centralizada] [lupa visual];
// - a partir de lg: [marca] [itens do menu] ... [empresa] [menu da conta].
export default function AppLayout() {
  const { usuario } = useAuth();
  const { status: statusEmpresa, nomeExibicao } = useEmpresa();
  const logout = useLogout();
  const { pathname } = useLocation();

  const headerRef = useRef(null);
  const togglerRef = useRef(null);
  const marcaRef = useRef(null);
  const mainRef = useRef(null);

  const perfil = usuario?.perfil;
  const itens = itensDoMenu(perfil, statusEmpresa);
  const rotuloPerfil = ROTULOS_PERFIS[perfil];
  const primeiroNome = usuario?.nome?.split(' ')[0] ?? '';
  // Sem empresa ativa, "/" redirecionaria o ADMIN ao cadastro: a marca já aponta para lá.
  const destinoMarca =
    statusEmpresa === 'ausente' && perfil === PERFIS.ADMIN ? '/empresa/cadastro' : '/';

  // Menu recolhido: guarda o caminho em que foi aberto; ao mudar de rota, fecha sozinho.
  const [menuAbertoEm, setMenuAbertoEm] = useState(null);
  const menuAberto = menuAbertoEm === pathname;
  const fecharMenu = () => setMenuAbertoEm(null);

  // Menu da conta controlado: não fecha ao clicar em Sair, para exibir "Saindo…" (RNF-FE-25).
  const [contaAberta, setContaAberta] = useState(false);

  // Enquanto o menu recolhido está aberto: Esc fecha e devolve o foco ao hambúrguer, toque fora
  // fecha e ampliar a janela até lg redefine o estado (sem JS do Bootstrap, RNF-FE-09).
  useEffect(() => {
    if (!menuAberto) return undefined;

    function aoTeclar(evento) {
      if (evento.key !== 'Escape') return;
      setMenuAbertoEm(null);
      togglerRef.current?.focus();
    }
    function aoTocar(evento) {
      if (!headerRef.current?.contains(evento.target)) setMenuAbertoEm(null);
    }
    const midiaLg = window.matchMedia(MIDIA_LG);
    function aoRedimensionar(evento) {
      if (evento.matches) setMenuAbertoEm(null);
    }

    document.addEventListener('keydown', aoTeclar);
    document.addEventListener('pointerdown', aoTocar);
    midiaLg.addEventListener('change', aoRedimensionar);
    return () => {
      document.removeEventListener('keydown', aoTeclar);
      document.removeEventListener('pointerdown', aoTocar);
      midiaLg.removeEventListener('change', aoRedimensionar);
    };
  }, [menuAberto]);

  // Troca de caminho: foco no main e rolagem ao topo. Primeira carga e mudanças só da query
  // string (busca, filtros, paginação, RNF-FE-27) não movem foco nem rolagem.
  const caminhoAnterior = useRef(pathname);
  useEffect(() => {
    if (caminhoAnterior.current === pathname) return;
    caminhoAnterior.current = pathname;
    mainRef.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [pathname]);

  function irParaConteudo(evento) {
    evento.preventDefault();
    mainRef.current?.focus();
  }

  function sair() {
    if (!logout.isPending) logout.mutate();
  }

  return (
    <div className="d-flex flex-column min-vh-100">
      <a
        href="#conteudo-principal"
        onClick={irParaConteudo}
        className="visually-hidden-focusable mn-skip-link"
      >
        Ir para o conteúdo principal
      </a>

      <header ref={headerRef}>
        <Navbar
          bg="primary"
          expand="lg"
          aria-label="Navegação principal"
          expanded={menuAberto}
          onToggle={(aberto) => setMenuAbertoEm(aberto ? pathname : null)}
          onSelect={fecharMenu}
        >
          {/* fluid: a barra ocupa toda a largura, com o logo junto à margem esquerda. */}
          <Container fluid>
            <Navbar.Toggle
              ref={togglerRef}
              aria-controls="menu-principal"
              aria-label="Abrir menu de navegação"
              className="order-0"
            />

            <Navbar.Brand
              ref={marcaRef}
              as={Link}
              to={destinoMarca}
              aria-label="MeuNegócio360 — início"
              className="order-1 mx-auto mx-lg-0 me-lg-4 ps-lg-3"
            >
              <img src={logo} alt="" width={457} height={96} className="mn-brand-logo" />
            </Navbar.Brand>

            {/* Busca global fora do escopo: ícone apenas visual, fora da ordem de foco. */}
            <span className="mn-navbar-icone order-2 d-lg-none" aria-hidden="true">
              <IconePesquisar />
            </span>

            <Navbar.Collapse id="menu-principal" className="order-3 order-lg-2">
              <Nav className="me-auto">
                {itens.map((item) => (
                  <Nav.Link
                    key={item.para}
                    as={NavLink}
                    to={item.para}
                    end={item.exato}
                    eventKey={item.para}
                  >
                    {item.rotulo}
                  </Nav.Link>
                ))}
              </Nav>

              {/* Tela larga: empresa truncada e menu da conta. */}
              <div className="d-none d-lg-flex align-items-center gap-3 pe-3">
                {nomeExibicao && (
                  <span
                    className="d-inline-block text-truncate fw-semibold mn-navbar-empresa"
                    title={nomeExibicao}
                  >
                    <span className="visually-hidden">Empresa: </span>
                    {nomeExibicao}
                  </span>
                )}
                {usuario && (
                  <Dropdown
                    align="end"
                    show={contaAberta}
                    onToggle={(aberto, { source }) => {
                      if (source !== 'select') setContaAberta(aberto);
                    }}
                  >
                    <Dropdown.Toggle
                      variant="outline-dark"
                      id="menu-conta"
                      aria-label={`Menu da conta de ${usuario.nome}`}
                    >
                      {primeiroNome}
                    </Dropdown.Toggle>
                    <Dropdown.Menu className="mn-menu-conta">
                      <Dropdown.ItemText className="fw-semibold text-break">
                        {usuario.nome}
                      </Dropdown.ItemText>
                      {rotuloPerfil && <Dropdown.ItemText>{rotuloPerfil}</Dropdown.ItemText>}
                      {nomeExibicao && (
                        <Dropdown.ItemText className="text-break">{nomeExibicao}</Dropdown.ItemText>
                      )}
                      <Dropdown.Divider />
                      <Dropdown.Item as="button" onClick={sair} disabled={logout.isPending}>
                        {logout.isPending ? 'Saindo…' : 'Sair'}
                      </Dropdown.Item>
                    </Dropdown.Menu>
                  </Dropdown>
                )}
              </div>

              {/* Tela estreita: bloco da conta no painel, sem dropdown aninhado. */}
              <div className="d-lg-none d-flex flex-column gap-1 pt-2 pb-3 border-top border-dark">
                {nomeExibicao && (
                  <span className="fw-semibold text-break">
                    <span className="visually-hidden">Empresa: </span>
                    {nomeExibicao}
                  </span>
                )}
                {usuario && (
                  <span className="text-break">
                    <span className="visually-hidden">Usuário: </span>
                    {usuario.nome}
                  </span>
                )}
                {rotuloPerfil && (
                  <span>
                    <span className="visually-hidden">Perfil: </span>
                    {rotuloPerfil}
                  </span>
                )}
                <Button
                  variant="outline-dark"
                  className="w-100 mt-2"
                  onClick={sair}
                  disabled={logout.isPending}
                >
                  {logout.isPending ? 'Saindo…' : 'Sair'}
                </Button>
              </div>
            </Navbar.Collapse>
          </Container>
        </Navbar>
      </header>

      <main
        id="conteudo-principal"
        ref={mainRef}
        tabIndex={-1}
        className="container flex-grow-1 mn-conteudo"
      >
        <Outlet />
      </main>

      <AppFooter onVoltarAoTopo={() => marcaRef.current?.focus({ preventScroll: true })} />
    </div>
  );
}
