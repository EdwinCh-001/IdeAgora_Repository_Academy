import { useCallback, useEffect, useState } from 'react'
import { normalizePath } from './normalize-path'

export interface BrowserNavigation {
  currentPath: string
  navigate: (path: string) => void
  replacePath: (path: string) => void
}

export function useBrowserNavigation(): BrowserNavigation {
  const [currentPath, setCurrentPath] = useState(() =>
    normalizePath(window.location.pathname),
  )

  const updateHistory = useCallback(
    (path: string, replace: boolean) => {
      const [pathnamePart, hash] = path.split('#')
      const nextPath = path || '/'
      if (replace) {
        window.history.replaceState({}, '', nextPath)
      } else {
        window.history.pushState({}, '', nextPath)
      }
      setCurrentPath(normalizePath(pathnamePart || '/'))

      if (hash) {
        window.setTimeout(() => {
          document.getElementById(hash)?.scrollIntoView({
            behavior: 'smooth',
            block: 'start',
          })
        }, 80)
      } else {
        window.scrollTo({ top: 0, behavior: 'auto' })
      }
    },
    [],
  )

  const navigate = useCallback(
    (path: string) => updateHistory(path, false),
    [updateHistory],
  )
  const replacePath = useCallback(
    (path: string) => updateHistory(path, true),
    [updateHistory],
  )

  useEffect(() => {
    const syncPath = () => {
      setCurrentPath(normalizePath(window.location.pathname))
    }

    window.addEventListener('popstate', syncPath)
    return () => window.removeEventListener('popstate', syncPath)
  }, [])

  return { currentPath, navigate, replacePath }
}
