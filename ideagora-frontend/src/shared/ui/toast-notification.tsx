import { useEffect } from 'react'
import { createPortal } from 'react-dom'
import { AnimatePresence, m } from 'framer-motion'
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react'

interface ToastNotificationProps {
  errorMessage?: string
  successMessage?: string
  infoMessage?: string
  onClose: () => void
}

export function ToastNotification({
  errorMessage,
  successMessage,
  infoMessage,
  onClose,
}: ToastNotificationProps) {
  const kind = errorMessage
    ? 'error'
    : successMessage
      ? 'success'
      : infoMessage
        ? 'info'
        : null
  const message = errorMessage || successMessage || infoMessage || ''
  const title =
    kind === 'error'
      ? 'No se pudo completar'
      : kind === 'success'
        ? 'Listo'
        : kind === 'info'
          ? 'Información'
        : ''
  const Icon =
    kind === 'error' ? AlertCircle : kind === 'success' ? CheckCircle2 : Info

  useEffect(() => {
    if (!kind) return
    const timeout = window.setTimeout(onClose, kind === 'error' ? 7000 : 4500)
    return () => window.clearTimeout(timeout)
  }, [kind, message, onClose])

  return createPortal(
    <AnimatePresence>
      {kind && (
        <m.div
          className="toast-viewport"
          key={`${kind}-${message}`}
          initial={{ opacity: 0, y: -12 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          transition={{ duration: 0.18, ease: 'easeOut' }}
        >
          <section
            className={`toast-notification is-${kind}`}
            role={kind === 'error' ? 'alert' : 'status'}
            aria-labelledby="toast-title"
            aria-describedby="toast-message"
          >
            <span className="toast-icon">
              <Icon size={21} aria-hidden="true" />
            </span>
            <div className="toast-copy">
              <h2 id="toast-title">{title}</h2>
              <p id="toast-message">{message}</p>
            </div>
            <button
              className="toast-close"
              type="button"
              aria-label="Cerrar notificación"
              onClick={onClose}
            >
              <X size={17} aria-hidden="true" />
            </button>
          </section>
        </m.div>
      )}
    </AnimatePresence>,
    document.body,
  )
}
