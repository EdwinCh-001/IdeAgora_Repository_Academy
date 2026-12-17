const apiBaseUrl = import.meta.env.VITE_API_URL ?? 'http://localhost:3000'

export function resolveApiAssetUrl(path: string | null): string | null {
  if (!path) return null
  if (/^https?:\/\//i.test(path)) return path
  return `${apiBaseUrl.replace(/\/+$/, '')}/${path.replace(/^\/+/, '')}`
}
