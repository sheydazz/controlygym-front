import type { Gym } from '../types.ts'

export function PlatformMark({ size = 36 }: { size?: number }) {
  return (
    <svg className="platform-mark" width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
      <rect width="32" height="32" rx="9" fill="currentColor" />
      <circle cx="16" cy="16" r="6.5" fill="none" stroke="#fff" strokeWidth="1.8" />
      <circle cx="16" cy="16" r="1.7" fill="#fff" />
    </svg>
  )
}

export function BrandMark({
  gym,
  size,
  className = '',
}: {
  gym: Pick<Gym, 'name' | 'logo'> | null
  size?: number
  className?: string
}) {
  const style = size ? { width: size, height: size, fontSize: Math.round(size * 0.42) } : undefined
  const letter = (gym?.name || 'C').trim().charAt(0).toUpperCase() || 'C'
  if (gym?.logo) {
    return (
      <span className={`mark has-logo ${className}`} style={style}>
        <img src={gym.logo} alt="" />
      </span>
    )
  }
  return (
    <span className={`mark ${className}`} style={style}>
      {letter}
    </span>
  )
}
