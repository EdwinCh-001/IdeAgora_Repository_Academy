import { m } from 'framer-motion'
import { ArrowRight, BadgeCheck, Building2, UsersRound } from 'lucide-react'
import type { AuthenticatedUser } from '../../auth/types/auth-types'
import { PublicLayout } from '../../../shared/ui/public-layout'
import teamPhoto from '../../../assets/auth-students.jpg'

interface AboutPageProps {
  onNavigate: (path: string) => void
  user?: AuthenticatedUser | null
  onLogout?: () => Promise<void>
}

const directiveTeam = [
  {
    name: 'Ing. Lorena Chulde',
    role: 'Dirección y Product Owner',
    initials: 'LC',
  },
  {
    name: 'Edwin Chusin',
    role: 'Desarrollo de la plataforma',
    initials: 'EC',
  },
  {
    name: 'Equipo IdeAgora',
    role: 'Comunidad y acompañamiento',
    initials: 'IA',
  },
]

const founders = [
  {
    name: 'Ing. Lorena Chulde',
    role: 'Dirección del proyecto',
    initials: 'LC',
  },
  {
    name: 'Edwin Chusin',
    role: 'Desarrollo y tecnología',
    initials: 'EC',
  },
]

export function AboutPage({ onNavigate, user, onLogout }: AboutPageProps) {
  return (
    <PublicLayout
      currentPath="/quienes-somos"
      onNavigate={onNavigate}
      user={user}
      onLogout={onLogout}
    >
      <section className="about-hero page-container">
        <span className="section-eyebrow">Quiénes somos</span>
        <h1>Una comunidad para compartir conocimiento.</h1>
        <p>
          IdeAgora conecta a la comunidad universitaria para que las ideas
          encuentren colaboración, acompañamiento y visibilidad.
        </p>
      </section>

      <div className="about-cards page-container">
        <m.section
          className="about-card about-card-mission"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45 }}
        >
          <div className="about-card-media">
            <img
              src={teamPhoto}
              alt="Estudiantes conversando y colaborando en equipo"
            />
          </div>
          <div className="about-card-copy">
            <span className="about-card-icon">
              <Building2 size={20} aria-hidden="true" />
            </span>
            <h2>Nuestra misión</h2>
            <p>
              Crear un espacio académico común donde estudiantes y directores
              puedan descubrir proyectos, colaborar entre universidades y dar
              visibilidad al conocimiento que se produce en las aulas.
            </p>
            <p>
              Buscamos que cada idea encuentre las personas y el acompañamiento
              que necesita para crecer.
            </p>
          </div>
        </m.section>

        <m.section
          className="about-card about-card-team"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.08 }}
        >
          <div className="about-card-heading">
            <span className="about-card-icon">
              <UsersRound size={20} aria-hidden="true" />
            </span>
            <h2>Nuestro equipo directivo</h2>
            <p>Las personas que impulsan la plataforma y su comunidad.</p>
          </div>
          <div className="people-grid">
            {directiveTeam.map((person) => (
              <article className="person-card" key={person.name}>
                <span className="person-avatar" aria-hidden="true">
                  {person.initials}
                </span>
                <strong>{person.name}</strong>
                <span>{person.role}</span>
              </article>
            ))}
          </div>
        </m.section>

        <m.section
          className="about-card about-card-founders"
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.16 }}
        >
          <div className="about-card-heading">
            <span className="about-card-icon">
              <BadgeCheck size={20} aria-hidden="true" />
            </span>
            <h2>Fundadores</h2>
            <p>El origen de IdeAgora y las personas que lo hicieron posible.</p>
          </div>
          <div className="people-grid people-grid-two">
            {founders.map((person) => (
              <article className="person-card" key={person.name}>
                <span className="person-avatar" aria-hidden="true">
                  {person.initials}
                </span>
                <strong>{person.name}</strong>
                <span>{person.role}</span>
              </article>
            ))}
          </div>
        </m.section>
      </div>

      <section className="about-cta page-container">
        <div>
          <span className="section-eyebrow">Sé parte de la red</span>
          <h2>Comparte tu proyecto con la comunidad.</h2>
          <p>
            Crea tu cuenta institucional y empieza a explorar lo que otras
            universidades están construyendo.
          </p>
        </div>
        <button
          className="button button-primary"
          type="button"
          onClick={() => onNavigate(user ? '/explorar' : '/registro')}
        >
          {user ? 'Explorar proyectos' : 'Crear mi cuenta'}
          <ArrowRight size={17} aria-hidden="true" />
        </button>
      </section>
    </PublicLayout>
  )
}
