import { useId } from 'react'
import { ApiProblem } from '@orbit/api/problem'
import { BrandMark } from '@/components/common/BrandMark'
import chizzgyLogo from '@/features/auth/assets/chizzgy-logo.png'
import { AuthMascots } from '@/features/auth/components/AuthMascots'
import { AuthPattern } from '@/features/auth/components/AuthPattern'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { PasswordInput } from '@/components/ui/password-input'
import { Label } from '@/components/ui/label'
import { cn } from 'cn'

export function AuthInput({ label, value, onChange, type = 'text', required = true }: { label: string; value: string; onChange?: (value: string) => void; type?: string; required?: boolean }) {
  const id = useId()
  const props = { id, required, readOnly: !onChange, value, onChange: (event: React.ChangeEvent<HTMLInputElement>) => onChange?.(event.target.value) }
  return <div className="grid gap-1.5"><Label htmlFor={id} className={cn('gap-1 text-muted-foreground', required && onChange && "after:text-primary after:content-['*']")}>{label}</Label>{type === 'password' ? <PasswordInput {...props} /> : <Input type={type} {...props} />}</div>
}

/** The centred card every auth screen sits in, under a soft accent glow. */
export function AuthCard({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    // body hides overflow (the app shell scrolls its own panes), so a card taller than the window scrolls here.
    <main className="relative grid h-full place-items-center overflow-y-auto bg-background bg-[radial-gradient(ellipse_60%_45%_at_50%_0%,color-mix(in_oklch,var(--primary)_14%,transparent),transparent)] px-6 pt-24 pb-10">
      <AuthPattern />
      <section data-slot="auth-card" className={cn('relative z-10 w-[min(100%,460px)] rounded-xl border bg-card p-6 shadow-lg', className)}>{children}</section>
    </main>
  )
}

export function AuthBrand() {
  return <span className="flex items-center gap-2 text-[0.8125rem] font-bold tracking-[0.08em] text-primary uppercase"><BrandMark size={22} />Chizzgy</span>
}

/** Header, an inset panel with the fields and actions, and an optional footer row (Coolify's sign-in layout). */
export function AuthForm({ title, description, children, error, pending, submitLabel, onSubmit, actions, footer }: { title: string; description?: string; children: React.ReactNode; error: Error | null; pending: boolean; submitLabel: string; onSubmit: () => Promise<unknown>; actions?: React.ReactNode; footer?: React.ReactNode }) {
  return (
    <AuthCard className="p-0"><form onSubmit={(event) => {
      event.preventDefault()
      // Dismiss the mobile keyboard before replacing the login form with the app.
      if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
      void onSubmit().catch(() => undefined)
    }}>
      <header className="relative grid gap-1 px-6 pt-6 pb-5">
        <div className="relative z-10 grid max-w-[52%] gap-1.5">
          <h1 className="flex items-center gap-1 text-xl font-semibold">
            <img src={chizzgyLogo} alt="" decoding="async" draggable={false} className="size-7 shrink-0 object-contain invert dark:invert-0" />
            <span className={title.toLowerCase() === 'chizzgy' ? 'auth-brand-title' : undefined}>{title}</span>
          </h1>
          {description ? <p className="text-[0.8125rem] text-muted-foreground">{description}</p> : null}
        </div>
        <AuthMascots />
      </header>
      <div className={cn('relative z-10 -mx-px grid gap-4 rounded-xl border bg-background/40 p-6', !footer && '-mb-px')}>
        {children}
        {error ? <p className="text-[0.8125rem] text-destructive" role="alert">{error instanceof ApiProblem ? error.detail : 'The server could not complete the request.'}</p> : null}
        <div className="grid gap-3"><Button type="submit" size="lg" disabled={pending}>{pending ? 'Please wait…' : submitLabel}</Button>{actions}</div>
      </div>
      {footer ? <div className="px-6 py-4 text-center text-[0.8125rem] text-muted-foreground">{footer}</div> : null}
    </form></AuthCard>
  )
}
