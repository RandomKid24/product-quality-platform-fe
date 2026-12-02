'use client';

import * as React from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, useWatch } from 'react-hook-form';
import { z } from 'zod';
import { Button } from './button';
import { LogInIcon } from './icons';
import { Input } from './input';
import { Label } from './label';
import { PasswordInput } from './password-input';
import { cn } from '@/lib/utils';

const COMMON = ['gmail.com', 'yahoo.com', 'outlook.com', 'hotmail.com', 'icloud.com'];
const TYPOS: Record<string, string> = {
  'gmial.com': 'gmail.com', 'gmai.com': 'gmail.com', 'gmal.com': 'gmail.com', 'gnail.com': 'gmail.com', 'gamil.com': 'gmail.com',
  'yaho.com': 'yahoo.com', 'yahooo.com': 'yahoo.com', 'outlok.com': 'outlook.com', 'hotmial.com': 'hotmail.com', 'iclod.com': 'icloud.com',
};

/** "ana@gmial.com" gives "ana@gmail.com"; null when the domain looks fine. */
export function suggestEmail(email: string): string | null {
  const [local, domain = ''] = email.trim().split('@');
  const d = domain.toLowerCase();
  // ponytail: a fixed list of frequent misspellings, no edit distance, so real company domains are never "corrected"
  const fixed = TYPOS[d] ?? COMMON.find((c) => d === c.replace(/\.com$/, '.con') || d === c.replace(/\.com$/, '.co'));
  return local && fixed ? `${local}@${fixed}` : null;
}

function readEmail(email: string) {
  const [local = '', domain = ''] = email.trim().split('@');
  const words = local.split('+')[0].split(/[._-]+/).map((w) => w.replace(/\d+$/, '')).filter(Boolean);
  const name = words.map((w) => w[0].toUpperCase() + w.slice(1)).join(' ');
  const initials = [words[0], words.length > 1 ? words[words.length - 1] : ''].map((w) => w?.[0] ?? '').join('').toUpperCase();
  return { name, initials, domain: domain.toLowerCase() };
}

type Status = 'idle' | 'checking' | 'admitted' | 'refused';
const STAMP: Record<Status, [string, string]> = {
  idle: ['Not signed in', 'text-muted-foreground border-border'],
  checking: ['Checking', 'text-primary border-primary'],
  admitted: ['Admitted', 'text-success border-success'],
  refused: ['Not admitted', 'text-destructive border-destructive'],
};

/** Bar widths come from the email only. The password is never read here, so the screen cannot leak anything about it. */
function bars(seed: string) {
  let h = 2166136261;
  return Array.from({ length: 44 }, (_, i) => {
    h = Math.imul(h ^ (seed.charCodeAt(i % (seed.length || 1)) || i), 16777619) >>> 0;
    return 1 + (h % 4);
  });
}

/**
 * Lets the pass be grabbed and swung: it hangs from its top edge, follows the pointer while held, and swings back with a damped spring.
 * Local edit to befui's file. With reduced motion it still follows the pointer but returns without swinging.
 */
function usePendulum() {
  const ref = React.useRef<HTMLDivElement>(null)
  const state = React.useRef({ angle: 0, speed: 0, grab: null as null | { from: number; start: number; last: number; time: number }, frame: 0 })
  const paint = () => { if (ref.current) ref.current.style.transform = `rotate(${state.current.angle}deg)` }
  const pivotAngle = (e: React.PointerEvent) => {
    const box = ref.current!.getBoundingClientRect()
    return (Math.atan2(e.clientX - (box.left + box.width / 2), Math.max(e.clientY - box.top, 40)) * 180) / Math.PI
  }
  const settle = () => {
    const s = state.current
    cancelAnimationFrame(s.frame)
    if (matchMedia?.('(prefers-reduced-motion: reduce)').matches) { s.angle = 0; s.speed = 0; paint(); return }
    let before = performance.now()
    const step = (now: number) => {
      const dt = Math.min((now - before) / 1000, 0.032)
      before = now
      s.speed += (-70 * s.angle - 3.2 * s.speed) * dt // a spring pulling to hang straight, with some drag
      s.angle += s.speed * dt
      paint()
      if (Math.abs(s.angle) > 0.05 || Math.abs(s.speed) > 0.5) s.frame = requestAnimationFrame(step)
      else { s.angle = 0; s.speed = 0; paint() }
    }
    s.frame = requestAnimationFrame(step)
  }
  React.useEffect(() => () => cancelAnimationFrame(state.current.frame), [])
  return {
    ref,
    handlers: {
      onPointerDown: (e: React.PointerEvent) => {
        if (e.button !== 0 && e.pointerType === 'mouse') return
        const s = state.current
        cancelAnimationFrame(s.frame)
        e.currentTarget.setPointerCapture?.(e.pointerId)
        const a = pivotAngle(e)
        s.grab = { from: a, start: s.angle, last: s.angle, time: performance.now() }
      },
      onPointerMove: (e: React.PointerEvent) => {
        const s = state.current
        if (!s.grab) return
        const next = Math.max(-50, Math.min(50, s.grab.start + pivotAngle(e) - s.grab.from))
        const now = performance.now()
        s.speed = ((next - s.grab.last) / Math.max(now - s.grab.time, 8)) * 1000
        s.grab.last = next; s.grab.time = now; s.angle = next
        paint()
      },
      onPointerUp: () => { if (state.current.grab) { state.current.grab = null; settle() } },
      onPointerCancel: () => { if (state.current.grab) { state.current.grab = null; settle() } },
    },
  }
}

function Pass({ appName, email, status }: { appName: string; email: string; status: Status }) {
  const { name, initials, domain } = readEmail(email);
  const [stamp, tone] = STAMP[status];
  const swing = usePendulum();
  return (
    <div ref={swing.ref} {...swing.handlers} data-testid="pass" className="flex w-full max-w-72 origin-top cursor-grab touch-pan-y select-none flex-col will-change-transform active:cursor-grabbing">
      <div aria-hidden className="mx-auto -mb-px min-h-16 w-6 flex-1 bg-foreground/80 max-md:hidden" />
      <div className="rounded-xl border bg-card shadow-lg">
        <div className="px-5 pt-3">
          <div aria-hidden className="mx-auto mb-3 h-2 w-14 rounded-full border bg-muted max-md:hidden" />
          <div className="flex items-baseline justify-between gap-3 border-b pb-2 text-xs text-muted-foreground">
            <span className="truncate font-semibold text-foreground">{appName}</span>
            <span>Entry pass</span>
          </div>
        </div>
        <div className="flex items-center gap-4 px-5 py-4 md:flex-col md:items-start">
          <div aria-hidden className="grid size-14 shrink-0 place-items-center rounded-md bg-foreground text-xl font-semibold text-background md:size-24 md:text-3xl">{initials || '?'}</div>
          <dl className="grid min-w-0 gap-0.5">
            <dt className="sr-only">Name</dt>
            <dd className={cn('truncate text-lg font-semibold tracking-tight md:text-2xl', !name && 'text-muted-foreground')}>{name || 'Your name'}</dd>
            <dt className="sr-only">Company domain</dt>
            <dd className="truncate font-mono text-xs text-muted-foreground">{domain || (!email.trim() ? 'your-company.com' : email.includes('@') ? '\u00a0' : 'Username')}</dd>
          </dl>
        </div>
        <div className="relative border-t border-dashed px-5 py-4 max-md:hidden">
          <span aria-hidden className="absolute -left-2 -top-2 size-4 rounded-full border-r bg-muted" />
          <span aria-hidden className="absolute -right-2 -top-2 size-4 rounded-full border-l bg-muted" />
          <div aria-hidden className="flex h-9 items-stretch gap-0.5 overflow-hidden">
            {bars(email.trim().toLowerCase()).map((w, i) => <span key={i} className="bg-foreground" style={{ width: w }} />)}
          </div>
        </div>
        <div className="flex justify-end border-t px-5 py-3">
          <span key={status} data-testid="pass-stamp" className={cn('-rotate-3 rounded-sm border-2 px-2.5 py-1 font-mono text-xs font-semibold uppercase tracking-widest motion-safe:animate-pop', tone)}>{stamp}</span>
        </div>
      </div>
      <div aria-hidden className="min-h-16 flex-1 max-md:hidden" />
    </div>
  );
}

export interface LoginValues { username: string; password: string }

// The server trims both values itself, so they are sent as typed.
const schema = z.object({
  username: z.string().refine((v) => v.trim() !== '', 'Enter your email or username.'),
  password: z.string().refine((v) => v.trim() !== '', 'Enter your password.'),
});

export interface LoginPassProps {
  /** Check the credentials here. Throw an Error to show its message (with `fields` for per-field errors); resolve to stamp the pass. */
  onSignIn: (values: LoginValues) => Promise<void> | void;
  appName?: string;
  /** A message to show before the first try, for example why the person was signed out. */
  notice?: string;
  /** Shown under the button. */
  footer?: React.ReactNode;
  className?: string;
}

/** A sign-in screen where an entry pass fills in from the email, so a wrong account or domain typo is visible before submitting. */
export function LoginPass({ onSignIn, appName = 'Acme', notice, footer, className }: LoginPassProps) {
  const id = React.useId();
  const [status, setStatus] = React.useState<Status>('idle');
  const [caps, setCaps] = React.useState(false);
  const { register, handleSubmit, setValue, setError, setFocus, clearErrors, control, formState: { errors } } = useForm<LoginValues>({
    resolver: zodResolver(schema),
    defaultValues: { username: '', password: '' },
  });
  const username = useWatch({ control, name: 'username' });
  const suggestion = suggestEmail(username);
  const busy = status === 'checking' || status === 'admitted';
  const formError = errors.root?.message ?? (status === 'idle' ? notice : undefined);

  function edited() {
    clearErrors();
    setStatus('idle');
  }

  const submit = handleSubmit(async (values) => {
    setStatus('checking');
    try {
      await onSignIn(values);
      setStatus('admitted');
    } catch (err) {
      setStatus('refused');
      const fields = (err as { fields?: Record<string, string[]> }).fields ?? {};
      const named = (['username', 'password'] as const).filter((name) => fields[name]?.length);
      for (const name of named) setError(name, { message: fields[name]!.join(' ') });
      setError('root', { message: err instanceof Error && err.message ? err.message : 'Could not sign in. Try again.' });
      setFocus(named[0] ?? 'password');
    }
  });

  const capsCheck = (e: React.KeyboardEvent) => setCaps(e.getModifierState?.('CapsLock') ?? false);

  return (
    <div className={cn('grid min-h-dvh w-full content-start bg-background md:grid-cols-2 md:content-stretch', className)}>
      <div className="flex justify-center overflow-hidden bg-muted p-5 max-md:pt-16 md:order-2 md:border-l md:py-0">
        <Pass appName={appName} email={username} status={status} />
      </div>
      <div className="grid place-items-center bg-card px-6 py-10">
        <form onSubmit={(e) => { e.preventDefault(); if (!busy) void submit(); }} noValidate className="grid w-full max-w-80 gap-5 [--control-h:2.75rem] [--autofill-bg:var(--card)]">
          <div className="grid gap-2">
            <h1 className="text-3xl font-semibold tracking-tight">Sign in</h1>
            <p className="text-sm text-muted-foreground">Your pass fills in as you type. Check it is you.</p>
          </div>
          <div className="grid gap-2">
            <Label htmlFor={`${id}-user`}>Email or username</Label>
            <Input {...register('username', { onChange: edited })} id={`${id}-user`} className="bg-card" autoComplete="username" autoCapitalize="none" autoCorrect="off" spellCheck={false} autoFocus placeholder="name@company.com" readOnly={busy} aria-invalid={!!errors.username} aria-describedby={errors.username ? `${id}-user-err` : undefined} />
            {errors.username && <p id={`${id}-user-err`} className="text-xs text-destructive">{errors.username.message}</p>}
            {suggestion && (
              <p className="text-xs text-muted-foreground">
                Did you mean <button type="button" className="font-semibold text-foreground underline underline-offset-2" onClick={() => { setValue('username', suggestion); edited(); setFocus('password'); }}>{suggestion}</button>?
              </p>
            )}
          </div>
          <div className="grid gap-2 [&_input]:bg-card" onKeyDown={capsCheck} onKeyUp={capsCheck}>
            <Label htmlFor={`${id}-pw`}>Password</Label>
            <PasswordInput {...register('password', { onChange: edited })} id={`${id}-pw`} autoComplete="current-password" readOnly={busy} aria-invalid={!!errors.password || status === 'refused'} aria-describedby={errors.password ? `${id}-pw-err` : undefined} />
            {errors.password && <p id={`${id}-pw-err`} className="text-xs text-destructive">{errors.password.message}</p>}
            {caps && <p className="text-xs font-medium text-foreground">Caps Lock is on.</p>}
          </div>
          {formError && <p role="alert" className="border-l-2 border-destructive pl-3 text-sm text-destructive">{formError}</p>}
          <Button type="submit" size="lg" loading={status === 'checking'} disabled={status === 'admitted'}>
            {status === 'checking' ? 'Signing in' : status === 'admitted' ? 'Signed in' : <><LogInIcon /> Sign in</>}
          </Button>
          {footer && <div className="border-t pt-4 text-[13px] text-muted-foreground">{footer}</div>}
          <p role="status" className="sr-only">{status === 'idle' ? '' : STAMP[status][0]}</p>
        </form>
      </div>
    </div>
  );
}
