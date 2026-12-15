import { cn } from 'cn'

/**
 * Chizzgy mark: dark glyph on light UI, white glyph on dark UI.
 * Sized in CSS; keep multiples of 2 so the mark stays sharp.
 */
export function BrandMark({ className, size = 18 }: { className?: string; size?: number }) {
  const style = { width: size, height: size }
  return (
    <span className={cn('relative inline-block shrink-0', className)} style={style} aria-hidden="true">
      <img src="/logo-light.png" alt="" className="size-full dark:hidden" />
      <img src="/logo-dark.png" alt="" className="hidden size-full dark:block" />
    </span>
  )
}
