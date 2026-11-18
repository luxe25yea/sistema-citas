const HUES = [172, 192, 210, 234, 258, 286, 314, 338, 20, 44]

function hashText(text: string): number {
  let hash = 0
  for (let index = 0; index < text.length; index += 1) {
    hash = (hash * 31 + text.charCodeAt(index)) % 100003
  }
  return hash
}

interface AvatarProps {
  name: string
  size?: 'sm' | 'md' | 'lg'
}

const SIZES = {
  sm: 'h-7 w-7 text-[10px]',
  md: 'h-9 w-9 text-xs',
  lg: 'h-11 w-11 text-sm',
}

/** Avatar con iniciales y color determinista: el mismo nombre siempre da el mismo tono. */
export function Avatar({ name, size = 'md' }: AvatarProps) {
  const hue = HUES[hashText(name) % HUES.length]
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
      className={`inline-flex shrink-0 items-center justify-center rounded-full font-bold ring-1 ring-inset ${SIZES[size]}`}
      style={{
        backgroundColor: `hsl(${hue} 55% 22%)`,
        color: `hsl(${hue} 85% 82%)`,
        boxShadow: `inset 0 0 0 1px hsl(${hue} 70% 55% / 0.25)`,
      }}
    >
      {initials}
    </span>
  )
}
