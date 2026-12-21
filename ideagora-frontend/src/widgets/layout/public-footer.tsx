import { ArrowUpRight, Mail } from 'lucide-react'

interface PublicFooterProps {
  onNavigate: (path: string) => void
}

const institutionMarks = ['EPN', 'ESPE', 'UPS', 'UTA', 'UG']

export function PublicFooter({ onNavigate }: PublicFooterProps) {
  const year = new Date().getFullYear()

  return (
    <footer className="site-footer">
      <div className="site-footer-inner page-container">
        <div className="site-footer-brand">
          <span className="platform-label platform-label-light">
            Proyectos académicos
          </span>
          <p>
            Un espacio de colaboración académica para descubrir, conectar y dar
            visibilidad a las ideas de la comunidad universitaria.
          </p>
          <span className="site-footer-note">
            <Mail size={15} aria-hidden="true" />
            contacto@ideagora.edu.ec
          </span>
        </div>

        <div className="site-footer-column">
          <span className="site-footer-heading">Plataforma</span>
          <button type="button" onClick={() => onNavigate('/explorar')}>
            Explorar proyectos
          </button>
          <button type="button" onClick={() => onNavigate('/quienes-somos')}>
            Quiénes somos
          </button>
          <button type="button" onClick={() => onNavigate('/iniciar-sesion')}>
            Iniciar sesión
          </button>
          <button type="button" onClick={() => onNavigate('/registro')}>
            Crear cuenta
          </button>
        </div>

        <div className="site-footer-column">
          <span className="site-footer-heading">Instituciones</span>
          <span className="site-footer-institution">
            Escuela Politécnica Nacional
          </span>
          <span className="site-footer-institution">
            Universidades aliadas del Ecuador
          </span>
          <a
            className="site-footer-link"
            href="https://www.epn.edu.ec"
            target="_blank"
            rel="noreferrer"
          >
            Visitar EPN
            <ArrowUpRight size={14} aria-hidden="true" />
          </a>
        </div>

        <div className="site-footer-column site-footer-institution-marks">
          <span className="site-footer-heading">Red académica</span>
          <div className="institution-mark-row">
            {institutionMarks.map((mark) => (
              <span className="institution-mark" key={mark}>
                {mark}
              </span>
            ))}
          </div>
          <p className="site-footer-small">
            Logos institucionales de referencia. La red se amplía con cada
            universidad registrada.
          </p>
        </div>
      </div>

      <div className="site-footer-bottom page-container">
        <span>© {year} IdeAgora. Todos los derechos reservados.</span>
        <span>Ideas que conectan. Conocimiento que transforma.</span>
      </div>
    </footer>
  )
}
