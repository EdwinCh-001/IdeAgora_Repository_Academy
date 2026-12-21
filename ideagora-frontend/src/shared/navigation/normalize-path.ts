export function normalizePath(path: string): string {
  const pathname = path.split('#')[0] || '/'
  const normalized = pathname.replace(/\/+$/, '')
  return normalized || '/'
}
