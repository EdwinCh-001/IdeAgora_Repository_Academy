import { m } from 'framer-motion'
import {
  ArrowRight,
  BookOpenCheck,
  Compass,
  GraduationCap,
  Lightbulb,
  Network,
  Sparkles,
} from 'lucide-react'
import type { AuthenticatedUser } from '../../auth/types/auth-types'
import { PublicLayout } from '../../../shared/ui/public-layout'
import heroImage from '../../../assets/hero-collaboration.jpg'

interface WelcomePageProps {
  onNavigate: (path: string) => void
  user?: AuthenticatedUser | null
  onLogout?: () => Promise<void>
}

const benefits = [
  {
    icon: Compass,
    title: 'Descubre',
    description:
      'Explora proyectos de distintas universidades y encuentra inspiración para tu propio trabajo.',
  },
  {
    icon: Network,
    title: 'Colabora',
    description:
      'Invita coautores, recibe retroalimentación de directores y conecta con personas afines.',
  },
  {
    icon: BookOpenCheck,
    title: 'Publica',
    description:
      'Da visibilidad a tu investigación más allá del aula y comparte conocimiento con la comunidad.',
  },
]

export function WelcomePage({
  onNavigate,
  user,
  onLogout,
}: WelcomePageProps) {
  const primaryTarget = user ? '/explorar' : '/registro'
  const primaryLabel = user ? 'Explorar proyectos' : 'Únete y busca proyectos'

  return (
    <PublicLayout
      currentPath="/"
      onNavigate={onNavigate}
      user={user}
      onLogout={onLogout}
    >
      <section className="landing-hero page-container">
        <m.div
          className="landing-hero-copy"
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, ease: 'easeOut' }}
        >
          <span className="eyebrow-chip">
            <Sparkles size={15} aria-hidden="true" />
            Comunidad académica interuniversitaria
          </span>
          <h1>
            Descubre, colabora e innova{' '}
            <span>compartiendo proyectos académicos</span>
          </h1>
          <p>
            Un espacio de colaboración académica para encontrar inspiración,
            conectar con tus pares y hacer crecer tus ideas en un ecosistema
            interuniversitario.
          </p>
          <div className="landing-hero-actions">
            <button
              className="button button-accent"
              type="button"
              onClick={() => onNavigate(primaryTarget)}
            >
              {primaryLabel}
              <ArrowRight size={17} aria-hidden="true" />
            </button>
            <button
              className="button button-ghost"
              type="button"
              onClick={() => onNavigate('/quienes-somos')}
            >
              Conoce IdeAgora
            </button>
          </div>
          <ul className="landing-hero-points">
            <li>
              <GraduationCap size={16} aria-hidden="true" />
              Proyectos de varias universidades
            </li>
            <li>
              <Lightbulb size={16} aria-hidden="true" />
              Ideas con acompañamiento académico
            </li>
          </ul>
        </m.div>

        <m.div
          className="landing-hero-media"
          initial={{ opacity: 0, scale: 0.97, y: 12 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.1, ease: 'easeOut' }}
        >
          <img
            src={heroImage}
            alt="Estudiantes colaborando alrededor de una mesa con computadoras y apuntes"
          />
          <div className="landing-media-badge">
            <span className="landing-media-badge-icon">
              <Network size={18} aria-hidden="true" />
            </span>
            <span>
              <strong>Ideas en movimiento</strong>
              <small>Colaboración entre universidades</small>
            </span>
          </div>
          <span className="landing-media-dot landing-media-dot-one" />
          <span className="landing-media-dot landing-media-dot-two" />
        </m.div>
      </section>

      <section className="landing-benefits" id="servicios">
        <div className="page-container">
          <m.div
            className="section-heading section-heading-center"
            initial={{ opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.35 }}
            transition={{ duration: 0.45 }}
          >
            <span className="section-eyebrow">Por qué unirse</span>
            <h2>El conocimiento crece cuando se comparte.</h2>
            <p>
              IdeAgora reúne a estudiantes, docentes y universidades alrededor
              de un mismo propósito: aprender y crear en comunidad.
            </p>
          </m.div>
          <div className="benefit-grid">
            {benefits.map(({ icon: Icon, title, description }, index) => (
              <m.article
                className="benefit-card"
                key={title}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.3 }}
                transition={{ duration: 0.4, delay: index * 0.08 }}
              >
                <span className="benefit-icon">
                  <Icon size={21} aria-hidden="true" />
                </span>
                <h3>{title}</h3>
                <p>{description}</p>
              </m.article>
            ))}
          </div>
        </div>
      </section>

      <section className="landing-about page-container" id="por-que-unirse">
        <div className="landing-about-copy">
          <span className="section-eyebrow">Una comunidad abierta</span>
          <h2>De la evaluación del aula a una red de conocimiento.</h2>
          <p>
            IdeAgora nace para que los proyectos académicos encuentren un
            público más amplio, sumen colaboraciones y dejen huella más allá de
            una calificación.
          </p>
          <button
            className="text-link"
            type="button"
            onClick={() => onNavigate('/quienes-somos')}
          >
            Conoce nuestra misión
            <ArrowRight size={16} aria-hidden="true" />
          </button>
        </div>
        <div className="landing-about-facts">
          <div className="fact-card">
            <strong>01</strong>
            <span>Un espacio común para todas las universidades.</span>
          </div>
          <div className="fact-card">
            <strong>02</strong>
            <span>Acompañamiento de directores y pares académicos.</span>
          </div>
          <div className="fact-card">
            <strong>03</strong>
            <span>Visibilidad real para tu trabajo de investigación.</span>
          </div>
        </div>
      </section>

      <section className="landing-cta page-container">
        <div className="landing-cta-card">
          <div>
            <span className="section-eyebrow">Tu siguiente paso</span>
            <h2>Tu próxima idea puede empezar hoy.</h2>
            <p>
              Únete a IdeAgora y descubre lo que puedes crear junto a tu
              comunidad académica.
            </p>
          </div>
          <button
            className="button button-primary"
            type="button"
            onClick={() => onNavigate(primaryTarget)}
          >
            {primaryLabel}
            <ArrowRight size={17} aria-hidden="true" />
          </button>
        </div>
      </section>
    </PublicLayout>
  )
}
