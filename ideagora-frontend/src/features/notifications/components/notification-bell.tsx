import { useCallback, useEffect, useRef, useState } from 'react'
import {
  Bell,
  BellOff,
  CheckCheck,
  LoaderCircle,
  TriangleAlert,
} from 'lucide-react'
import { getApiErrorMessage } from '../../../shared/api/api-client'
import { notificationsApi } from '../api/notifications-api'
import type {
  Notification,
  NotificationList,
} from '../types/notification-types'

interface NotificationBellProps {
  onNavigate?: (path: string) => void
  onOpen?: () => void
  buttonClassName?: string
}

function formatDate(value: string): string {
  return new Intl.DateTimeFormat('es-EC', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value))
}

function targetPath(notification: Notification): string | null {
  switch (notification.type) {
    case 'PROJECT_INVITATION':
      return '/invitaciones'
    case 'PROJECT_REVIEW_DECISION':
      return notification.entityId
        ? `/mis-proyectos/${notification.entityId}`
        : '/mis-proyectos'
    case 'DIRECTOR_PROFILE_DECISION':
      return '/perfil'
    case 'PROJECT_MODERATION':
      return notification.entityId
        ? `/proyectos/${notification.entityId}`
        : '/mis-proyectos'
    default:
      return null
  }
}

export function NotificationBell({
  onNavigate,
  onOpen,
  buttonClassName = 'navbar-icon-button',
}: NotificationBellProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [list, setList] = useState<NotificationList | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState('')
  const [isMarking, setIsMarking] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)

  const load = useCallback(async () => {
    try {
      const result = await notificationsApi.list()
      setList(result)
      setErrorMessage('')
    } catch (error) {
      setErrorMessage(
        getApiErrorMessage(
          error,
          'No se pudieron cargar tus notificaciones.',
        ),
      )
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    let active = true
    void notificationsApi
      .list()
      .then((result) => {
        if (active) {
          setList(result)
          setErrorMessage('')
        }
      })
      .catch((error: unknown) => {
        if (active) {
          setErrorMessage(
            getApiErrorMessage(
              error,
              'No se pudieron cargar tus notificaciones.',
            ),
          )
        }
      })
      .finally(() => {
        if (active) setIsLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    if (!isOpen) return

    const closeOnOutsideClick = (event: MouseEvent) => {
      if (
        rootRef.current &&
        !rootRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false)
      }
    }
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsOpen(false)
    }

    document.addEventListener('mousedown', closeOnOutsideClick)
    window.addEventListener('keydown', closeOnEscape)
    return () => {
      document.removeEventListener('mousedown', closeOnOutsideClick)
      window.removeEventListener('keydown', closeOnEscape)
    }
  }, [isOpen])

  const toggle = () => {
    if (!isOpen) {
      onOpen?.()
      setIsLoading(true)
      void load()
    }
    setIsOpen((current) => !current)
  }

  const markAll = async () => {
    setIsMarking(true)
    setErrorMessage('')
    try {
      await notificationsApi.markAllRead()
      const now = new Date().toISOString()
      setList((current) =>
        current
          ? {
              items: current.items.map((notification) => ({
                ...notification,
                readAt: notification.readAt ?? now,
              })),
              unreadCount: 0,
            }
          : current,
      )
    } catch (error) {
      setErrorMessage(
        getApiErrorMessage(
          error,
          'No se pudieron marcar las notificaciones como leídas.',
        ),
      )
    } finally {
      setIsMarking(false)
    }
  }

  const openNotification = (notification: Notification) => {
    if (!notification.readAt) {
      void notificationsApi
        .markRead(notification.id)
        .then((updated) => {
          setList((current) =>
            current
              ? {
                  items: current.items.map((item) =>
                    item.id === updated.id ? updated : item,
                  ),
                  unreadCount: Math.max(0, current.unreadCount - 1),
                }
              : current,
          )
        })
        .catch((error: unknown) => {
          setErrorMessage(
            getApiErrorMessage(
              error,
              'No se pudo marcar la notificación como leída.',
            ),
          )
        })
    }

    const path = targetPath(notification)
    setIsOpen(false)
    if (path && onNavigate) onNavigate(path)
  }

  const unreadCount = list?.unreadCount ?? 0
  const items = list?.items ?? []

  return (
    <div className="navbar-menu-wrap" ref={rootRef}>
      <button
        className={`${buttonClassName} notification-trigger`}
        type="button"
        aria-label={
          unreadCount > 0
            ? `Notificaciones, ${unreadCount} sin leer`
            : 'Notificaciones'
        }
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        onClick={toggle}
      >
        <Bell size={19} aria-hidden="true" />
        {unreadCount > 0 && (
          <span className="notification-badge" aria-hidden="true">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <div className="navbar-popover notification-popover" role="dialog">
          <div className="notification-popover-head">
            <span className="navbar-popover-title">Notificaciones</span>
            {unreadCount > 0 && (
              <button
                className="notification-mark-all"
                type="button"
                disabled={isMarking}
                onClick={() => void markAll()}
              >
                {isMarking ? (
                  <LoaderCircle
                    className="spin"
                    size={14}
                    aria-hidden="true"
                  />
                ) : (
                  <CheckCheck size={14} aria-hidden="true" />
                )}
                Marcar todas
              </button>
            )}
          </div>

          {isLoading && !list ? (
            <p className="notification-state" role="status">
              <LoaderCircle className="spin" size={15} aria-hidden="true" />
              Cargando notificaciones…
            </p>
          ) : errorMessage ? (
            <p className="notification-state is-error" role="alert">
              <TriangleAlert size={15} aria-hidden="true" />
              {errorMessage}
            </p>
          ) : items.length === 0 ? (
            <p className="notification-state">
              <BellOff size={15} aria-hidden="true" />
              No tienes notificaciones por ahora.
            </p>
          ) : (
            <ul className="notification-list">
              {items.map((notification) => (
                <li key={notification.id}>
                  <button
                    className={`notification-item${notification.readAt ? '' : ' is-unread'}`}
                    type="button"
                    onClick={() => openNotification(notification)}
                  >
                    <span className="notification-item-dot" aria-hidden="true" />
                    <span className="notification-item-copy">
                      <strong>{notification.title}</strong>
                      <span>{notification.message}</span>
                      <small>{formatDate(notification.createdAt)}</small>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  )
}
