import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { AlertTriangle, Info } from 'lucide-react'
import {
  ConfirmationContext,
  type ConfirmAction,
  type ConfirmationOptions,
} from './use-confirmation'

interface ConfirmationRequest extends ConfirmationOptions {
  resolve: (confirmed: boolean) => void
}

function ConfirmationDialog({
  request,
  onCancel,
  onConfirm,
}: {
  request: ConfirmationRequest
  onCancel: () => void
  onConfirm: () => void
}) {
  const cancelButton = useRef<HTMLButtonElement>(null)
  const dialog = useRef<HTMLElement>(null)
  const previousFocus = useRef<HTMLElement | null>(null)

  useEffect(() => {
    previousFocus.current =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null
    cancelButton.current?.focus()
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onCancel()
      if (event.key !== 'Tab') return

      const buttons = dialog.current?.querySelectorAll<HTMLButtonElement>(
        'button:not(:disabled)',
      )
      if (!buttons?.length) return

      const firstButton = buttons[0]
      const lastButton = buttons[buttons.length - 1]
      if (event.shiftKey && document.activeElement === firstButton) {
        event.preventDefault()
        lastButton.focus()
      } else if (!event.shiftKey && document.activeElement === lastButton) {
        event.preventDefault()
        firstButton.focus()
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      previousFocus.current?.focus()
    }
  }, [onCancel])

  const Icon = request.destructive ? AlertTriangle : Info

  return (
    <div
      className="confirmation-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onCancel()
      }}
    >
      <section
        ref={dialog}
        className="confirmation-dialog"
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="confirmation-title"
        aria-describedby="confirmation-description"
      >
        <span
          className={`confirmation-icon${request.destructive ? ' is-destructive' : ''}`}
        >
          <Icon size={21} aria-hidden="true" />
        </span>
        <div className="confirmation-copy">
          <h2 id="confirmation-title">{request.title}</h2>
          <p id="confirmation-description">{request.description}</p>
        </div>
        <div className="confirmation-actions">
          <button
            ref={cancelButton}
            className="button button-secondary"
            type="button"
            onClick={onCancel}
          >
            {request.cancelLabel ?? 'Cancelar'}
          </button>
          <button
            className={`button button-primary${request.destructive ? ' is-destructive' : ''}`}
            type="button"
            onClick={onConfirm}
          >
            {request.confirmLabel ?? 'Confirmar'}
          </button>
        </div>
      </section>
    </div>
  )
}

export function ConfirmationProvider({ children }: { children: ReactNode }) {
  const queue = useRef<ConfirmationRequest[]>([])
  const [activeRequest, setActiveRequest] =
    useState<ConfirmationRequest | null>(null)

  const confirm = useCallback<ConfirmAction>((options) => {
    return new Promise((resolve) => {
      const request = { ...options, resolve }
      const wasEmpty = queue.current.length === 0
      queue.current = [...queue.current, request]
      if (wasEmpty) setActiveRequest(request)
    })
  }, [])

  const settle = useCallback((confirmed: boolean) => {
    const [current, ...remaining] = queue.current
    queue.current = remaining
    current?.resolve(confirmed)
    setActiveRequest(remaining[0] ?? null)
  }, [])
  const cancel = useCallback(() => settle(false), [settle])
  const accept = useCallback(() => settle(true), [settle])

  useEffect(
    () => () => {
      queue.current.forEach((request) => request.resolve(false))
      queue.current = []
    },
    [],
  )

  return (
    <ConfirmationContext.Provider value={confirm}>
      {children}
      {activeRequest && (
        <ConfirmationDialog
          request={activeRequest}
          onCancel={cancel}
          onConfirm={accept}
        />
      )}
    </ConfirmationContext.Provider>
  )
}
