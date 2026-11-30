interface AvatarProps {
  name: string
  size?: 'sm' | 'md' | 'lg'
}

const SIZES = {
  sm: 'h-7 w-7 text-[10px]',
  md: 'h-9 w-9 text-xs',
  lg: 'h-11 w-11 text-sm',
}

export function Avatar({ name, size = 'md' }: AvatarProps) {
  const initials =
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((word) => word[0]?.toUpperCase() ?? '')
      .join('') || '?'

  return (
    <span
      aria-hidden="true"
      className={`inline-flex shrink-0 items-center justify-center rounded-md font-semibold ${SIZES[size]}`}
      style={{
        backgroundColor: 'color-mix(in srgb, var(--brand) 12%, var(--surface))',
        color: 'var(--brand)',
      }}
    >
      {initials}
    </span>
  )
}
