import logo from '../../assets/logo.svg'

interface BrandLogoProps {
  variant?: 'default' | 'light'
  compact?: boolean
  className?: string
}

export function BrandLogo({
  variant = 'default',
  compact = false,
  className = '',
}: BrandLogoProps) {
  return (
    <span
      className={[
        'brand-logo',
        `brand-logo-${variant}`,
        compact ? 'is-compact' : '',
        className,
      ]
        .filter(Boolean)
        .join(' ')}
    >
      <span className="brand-logo-image-wrap" aria-hidden="true">
        <img className="brand-logo-image" src={logo} alt="" />
      </span>
      {!compact && <span className="brand-logo-1word">IdeAgora</span>}
    </span>
  )
}
