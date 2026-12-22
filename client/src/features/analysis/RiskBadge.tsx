import { formatLabel, type Criticality } from '../../api/types'

export function RiskBadge({ level }: { level: Criticality }) {
  const label = formatLabel(level)

  return (
    <span
      className={`status-badge badge-${level}`}
      aria-label={`Risk level: ${label}`}
    >
      <span className={`critical-dot critical-${level}`} aria-hidden="true" />
      Risk: {label}
    </span>
  )
}
