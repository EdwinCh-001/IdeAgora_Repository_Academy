interface TopographicBackgroundProps {
  className?: string
}

export function TopographicBackground({
  className = '',
}: TopographicBackgroundProps) {
  return (
    <div
      className={`topographic-background${className ? ` ${className}` : ''}`}
      aria-hidden="true"
    >
      <svg viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice">
        <g fill="none" stroke="currentColor" strokeWidth="1.1">
          <path d="M-60 128C170 46 352 188 548 148s316-122 532-30 326 20 420-36" />
          <path d="M-60 164C178 82 360 220 556 182s318-116 534-22 326 28 420-28" />
          <path d="M-60 200C186 118 368 252 564 216s320-110 536-14 326 36 420-20" />
          <path d="M-60 236C194 154 376 284 572 250s322-104 538-6 326 44 420-12" />
          <path d="M-60 272C202 190 384 316 580 284s324-98 540 2 326 52 420-4" />
          <path d="M-60 308C210 226 392 348 588 318s326-92 542 10 326 60 420 4" />
          <path d="M-60 700C150 606 338 744 534 702s312-132 528-38 328 24 438-38" />
          <path d="M-60 736C158 642 346 776 542 736s314-126 530-30 328 32 438-30" />
          <path d="M-60 772C166 678 354 808 550 770s316-120 532-22 328 40 438-22" />
          <path d="M-60 808C174 714 362 840 558 804s318-114 534-14 328 48 438-14" />
          <path d="M-60 844C182 750 370 872 566 838s320-108 536-6 328 56 438-6" />
        </g>
      </svg>
    </div>
  )
}
