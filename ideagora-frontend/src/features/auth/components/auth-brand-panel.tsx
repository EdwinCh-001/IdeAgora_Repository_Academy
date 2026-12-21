import { m } from 'framer-motion'
import authStudents from '../../../shared/assets/auth-students.jpg'

interface AuthBrandPanelProps {
  eyebrow: string
  title: string
  description: string
  footer?: string
}

export function AuthBrandPanel({
  eyebrow,
  title,
  description,
  footer = 'Una comunidad para investigar, crear y colaborar.',
}: AuthBrandPanelProps) {
  return (
    <m.aside
      className="auth-aside auth-brand-panel"
      initial={{ opacity: 0, x: -18 }}
      animate={{ opacity: 1, x: 0 }}
      transition={{ duration: 0.42, ease: 'easeOut' }}
    >
      <img
        className="auth-aside-photo"
        src={authStudents}
        alt=""
        aria-hidden="true"
      />
      <div className="auth-aside-overlay" aria-hidden="true" />
      <div className="auth-aside-content">
        <span className="platform-label platform-label-light">
          Proyectos académicos
        </span>
        <div className="aside-copy">
          <p className="aside-eyebrow">{eyebrow}</p>
          <h1>{title}</h1>
          <p>{description}</p>
        </div>
        <p className="aside-footer">{footer}</p>
      </div>
    </m.aside>
  )
}
