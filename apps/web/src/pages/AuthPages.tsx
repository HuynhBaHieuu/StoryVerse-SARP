import { zodResolver } from '@hookform/resolvers/zod';
import {
  loginSchema,
  registerSchema,
  type LoginInput,
  type RegisterInput,
} from '@storyverse/shared';
import {
  ArrowLeft,
  BadgeCheck,
  Compass,
  Eye,
  EyeOff,
  Info,
  ListChecks,
  MailCheck,
  MonitorSmartphone,
  ShieldCheck,
  Users,
  type LucideIcon,
} from 'lucide-react';
import { forwardRef, useState, type ComponentProps, type ReactNode } from 'react';
import { useForm, type FieldError } from 'react-hook-form';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { toast } from 'sonner';
import { Logo } from '@/components/layout/Logo';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import * as t from '@/i18n/app';
import { vi } from '@/i18n/vi';
import { api, API_URL, ApiError } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { cn } from '@/lib/utils';

const LINK = 'rounded font-medium text-lantern-soft hover:underline';

/** A glass form card beside a short pitch; the nebula stays visible around both. */
function AuthLayout({
  title,
  lead,
  steps,
  children,
  footer,
}: {
  title: string;
  lead: string;
  steps?: [LucideIcon, string][];
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <div className="gutter grid min-h-[calc(100svh-4rem)] items-center gap-10 py-10 desktop:grid-cols-[minmax(0,1fr)_480px] desktop:gap-16">
      <section className="stagger hidden max-w-xl desktop:block">
        <Logo />
        <h2 className="t-display mt-8 text-balance">{t.auth.perksTitle}</h2>
        {steps && (
          <ul className="mt-8 space-y-4">
            {steps.map(([Icon, text]) => (
              <li key={text} className="flex items-center gap-4 text-lg text-ink-muted">
                <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-mode-soft text-mode">
                  <Icon className="size-5" aria-hidden />
                </span>
                {text}
              </li>
            ))}
          </ul>
        )}
      </section>
      <section className="panel mx-auto w-full max-w-[480px] animate-[rise_.45s_var(--ease-out)] p-6 sm:p-8">
        <h1 className="t-page">{title}</h1>
        <p className="mt-2 text-ink-muted">{lead}</p>
        <div className="mt-7">{children}</div>
        {footer && (
          <div className="mt-6 space-y-2 border-t border-line pt-5 text-sm text-ink-muted">
            {footer}
          </div>
        )}
      </section>
    </div>
  );
}

function Field({
  id,
  label,
  error,
  hint,
  aside,
  children,
}: {
  id: string;
  label: string;
  error?: FieldError;
  hint?: string;
  aside?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="space-y-2">
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={id} className="text-sm font-medium">
          {label}
        </label>
        {aside}
      </div>
      {children}
      {error ? (
        <p id={`${id}-error`} className="text-sm text-cinnabar">
          {vi.errors[error.message ?? ''] ?? error.message}
        </p>
      ) : (
        hint && <p className="text-sm text-ink-muted">{hint}</p>
      )}
    </div>
  );
}

const PasswordInput = forwardRef<HTMLInputElement, ComponentProps<'input'>>(
  function PasswordInput(props, ref) {
    const [show, setShow] = useState(false);
    return (
      <div className="relative">
        <Input {...props} ref={ref} type={show ? 'text' : 'password'} className="h-12 pr-12" />
        <button
          type="button"
          onClick={() => setShow((s) => !s)}
          className="absolute right-1 top-1/2 grid size-10 -translate-y-1/2 place-items-center rounded-full text-ink-muted transition-colors hover:text-ink"
          aria-label={show ? vi.auth.hidePassword : vi.auth.showPassword}
        >
          {show ? <EyeOff className="size-5" /> : <Eye className="size-5" />}
        </button>
      </div>
    );
  },
);

function Actions({ cta, busy, error }: { cta: string; busy: boolean; error?: string }) {
  const google = () => {
    if (import.meta.env.VITE_GOOGLE_AUTH === 'true')
      window.location.href = `${API_URL}/auth/google`;
    else toast(vi.auth.googleUnavailable);
  };
  return (
    <div className="space-y-4">
      {error && (
        <p
          role="alert"
          className="rounded-xl border border-cinnabar/40 bg-cinnabar/10 px-3.5 py-2.5 text-sm text-cinnabar"
        >
          {error}
        </p>
      )}
      <Button type="submit" size="lg" className="w-full" disabled={busy}>
        {cta}
      </Button>
      <p className="flex items-center gap-3 text-xs text-ink-faint before:h-px before:flex-1 before:bg-line after:h-px after:flex-1 after:bg-line">
        {t.auth.or}
      </p>
      <Button type="button" variant="outline" size="lg" className="w-full" onClick={google}>
        <svg viewBox="0 0 24 24" className="size-[18px]!" aria-hidden>
          <path
            fill="#4285F4"
            d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5a5.6 5.6 0 0 1-2.4 3.6v3h3.9c2.3-2.1 3.5-5.2 3.5-8.8z"
          />
          <path
            fill="#34A853"
            d="M12 24c3.2 0 6-1.1 8-2.9l-3.9-3c-1.1.7-2.5 1.2-4.1 1.2-3.1 0-5.8-2.1-6.7-5H1.3v3.1A12 12 0 0 0 12 24z"
          />
          <path fill="#FBBC05" d="M5.3 14.3a7.2 7.2 0 0 1 0-4.6V6.6h-4a12 12 0 0 0 0 10.8z" />
          <path
            fill="#EA4335"
            d="M12 4.8c1.8 0 3.3.6 4.6 1.8l3.4-3.4A12 12 0 0 0 1.3 6.6l4 3.1c.9-2.8 3.6-4.9 6.7-4.9z"
          />
        </svg>
        {vi.auth.google}
      </Button>
    </div>
  );
}

const useRedirect = () => {
  const location = useLocation();
  return (location.state as { from?: string } | null)?.from ?? '/trang-chu';
};

export function LoginPage() {
  const { user, login } = useAuth();
  const to = useRedirect();
  const form = useForm<LoginInput>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });
  const { errors, isSubmitting } = form.formState;
  if (user) return <Navigate to={to} replace />;

  const submit = form.handleSubmit(async (values) => {
    try {
      const u = await login(values);
      toast.success(vi.auth.welcome(u.displayName)); // <Navigate> above redirects once `user` is set
    } catch (e) {
      form.setError('root', {
        message:
          e instanceof ApiError && e.status === 401
            ? vi.errors.invalidCredentials
            : vi.errors.network,
      });
    }
  });

  const [devices, veil, feed] = vi.auth.loginSteps;
  return (
    <AuthLayout
      title={t.auth.loginTitle}
      lead={t.auth.loginLead}
      steps={[
        [MonitorSmartphone, devices],
        [ShieldCheck, veil],
        [Users, feed],
      ]}
      footer={
        <>
          <p>
            {vi.auth.noAccount}{' '}
            <Link to="/dang-ky" className={LINK}>
              {vi.nav.register}
            </Link>
          </p>
          <p>
            {vi.auth.demoLead} <span className="text-ink">{vi.auth.demo}</span>
          </p>
        </>
      }
    >
      <form onSubmit={submit} noValidate className="space-y-5">
        <Field id="email" label={vi.auth.email} error={errors.email}>
          <Input
            id="email"
            type="email"
            autoComplete="email"
            placeholder={vi.auth.emailPlaceholder}
            className="h-12"
            aria-invalid={!!errors.email}
            {...form.register('email')}
          />
        </Field>
        <Field
          id="password"
          label={vi.auth.password}
          error={errors.password}
          aside={
            <Link to="/quen-mat-khau" className={cn(LINK, 'text-xs')}>
              {t.auth.forgot}
            </Link>
          }
        >
          <PasswordInput
            id="password"
            autoComplete="current-password"
            aria-invalid={!!errors.password}
            {...form.register('password')}
          />
        </Field>
        <Actions cta={vi.auth.loginCta} busy={isSubmitting} error={errors.root?.message} />
      </form>
    </AuthLayout>
  );
}

const FAVOURITES = [...Object.entries(vi.workTypes), ['', vi.auth.notSure]];

export function RegisterPage() {
  const { user, register } = useAuth();
  // The medium picked here opens Discovery already filtered to it once the account exists.
  const [favourite, setFavourite] = useState('');
  const form = useForm<RegisterInput>({
    resolver: zodResolver(registerSchema),
    defaultValues: { displayName: '', email: '', password: '' },
  });
  const { errors, isSubmitting } = form.formState;
  if (user)
    return <Navigate to={favourite ? `/kham-pha?type=${favourite}` : '/kham-pha'} replace />;

  const submit = form.handleSubmit(async (values) => {
    try {
      const u = await register(values);
      toast.success(vi.auth.welcome(u.displayName)); // <Navigate> above redirects once `user` is set
    } catch (e) {
      if (e instanceof ApiError && e.status === 409)
        form.setError('email', { message: 'emailTaken' });
      else form.setError('root', { message: vi.errors.network });
    }
  });

  const [explore, track, safe] = vi.auth.registerSteps;
  return (
    <AuthLayout
      title={t.auth.registerTitle}
      lead={t.auth.registerLead}
      steps={[
        [Compass, explore],
        [ListChecks, track],
        [ShieldCheck, safe],
      ]}
      footer={
        <p>
          {vi.auth.hasAccount}{' '}
          <Link to="/dang-nhap" className={LINK}>
            {vi.nav.login}
          </Link>
        </p>
      }
    >
      <form onSubmit={submit} noValidate className="space-y-5">
        <Field id="displayName" label={vi.auth.displayName} error={errors.displayName}>
          <Input
            id="displayName"
            autoComplete="nickname"
            placeholder={vi.auth.namePlaceholder}
            className="h-12"
            aria-invalid={!!errors.displayName}
            {...form.register('displayName')}
          />
        </Field>
        <Field id="email" label={vi.auth.email} error={errors.email}>
          <Input
            id="email"
            type="email"
            autoComplete="email"
            placeholder={vi.auth.emailPlaceholder}
            className="h-12"
            aria-invalid={!!errors.email}
            {...form.register('email')}
          />
        </Field>
        <Field
          id="password"
          label={vi.auth.password}
          error={errors.password}
          hint={vi.auth.passwordHint}
        >
          <PasswordInput
            id="password"
            autoComplete="new-password"
            aria-invalid={!!errors.password}
            {...form.register('password')}
          />
        </Field>
        <fieldset>
          <legend className="mb-2.5 text-sm font-medium">{vi.auth.favourite}</legend>
          <div className="flex flex-wrap gap-2">
            {FAVOURITES.map(([value, label]) => (
              <label key={value} className="relative flex h-9 items-center px-3.5">
                <input
                  type="radio"
                  name="favourite"
                  value={value}
                  checked={favourite === value}
                  onChange={() => setFavourite(value!)}
                  className="peer absolute inset-0 cursor-pointer appearance-none rounded-full border border-line-strong bg-[#17122a]/85 transition-colors duration-200 checked:border-transparent checked:bg-ink hover:border-lantern/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                />
                <span className="pointer-events-none relative text-sm font-medium text-ink-muted transition-colors peer-checked:text-[#120e20]">
                  {label}
                </span>
              </label>
            ))}
          </div>
        </fieldset>
        <Actions cta={vi.auth.registerCta} busy={isSubmitting} error={errors.root?.message} />
      </form>
    </AuthLayout>
  );
}

/** Password recovery has no endpoint yet: the form explains that instead of pretending to send. */
export function ForgotPasswordPage() {
  const [asked, setAsked] = useState(false);
  return (
    <AuthLayout
      title={t.auth.forgotTitle}
      lead={t.auth.forgotLead}
      footer={
        <Link to="/dang-nhap" className={cn(LINK, 'inline-flex items-center gap-1.5')}>
          <ArrowLeft className="size-4" aria-hidden /> {t.auth.backToLogin}
        </Link>
      }
    >
      <form
        className="space-y-5"
        onSubmit={(e) => {
          e.preventDefault();
          setAsked(true);
        }}
      >
        <Field id="email" label={vi.auth.email}>
          <Input
            id="email"
            type="email"
            required
            autoComplete="email"
            placeholder={vi.auth.emailPlaceholder}
            className="h-12"
          />
        </Field>
        {asked && (
          <p
            role="status"
            className="flex items-start gap-2.5 rounded-xl border border-line-strong bg-white/[0.04] px-3.5 py-3 text-sm text-ink-muted"
          >
            <Info className="mt-0.5 size-4 shrink-0 text-lantern" aria-hidden />
            {t.auth.forgotPending}
          </p>
        )}
        <Button type="submit" size="lg" className="w-full">
          {t.auth.forgotCta}
        </Button>
      </form>
    </AuthLayout>
  );
}

export function VerifyEmailPage() {
  const { user } = useAuth();
  const [sending, setSending] = useState(false);
  if (!user) return <Navigate to="/dang-nhap" state={{ from: '/xac-minh-email' }} replace />;
  const resend = async () => {
    setSending(true);
    try {
      await api.post('/auth/resend-verification');
      toast.success(vi.auth.verifySent(user.email));
    } catch {
      toast.error(vi.auth.verifySendFailed);
    } finally {
      setSending(false);
    }
  };
  return (
    <AuthLayout
      title={t.auth.verifyTitle}
      lead={user.emailVerified ? t.auth.verifyDone : t.auth.verifyLead(user.email)}
    >
      <div className="space-y-5">
        <span
          className={cn(
            'grid size-16 place-items-center rounded-2xl',
            user.emailVerified ? 'bg-jade/15 text-jade' : 'bg-mode-soft text-mode',
          )}
        >
          {user.emailVerified ? (
            <BadgeCheck className="size-8" aria-hidden />
          ) : (
            <MailCheck className="size-8" aria-hidden />
          )}
        </span>
        {!user.emailVerified && (
          <ul className="list-disc space-y-1.5 pl-5 text-sm text-ink-muted">
            {t.auth.verifyTips.map((tip) => (
              <li key={tip}>{tip}</li>
            ))}
          </ul>
        )}
        <div className="flex flex-wrap gap-2.5">
          {!user.emailVerified && (
            <Button onClick={resend} disabled={sending}>
              {vi.auth.verifyResend}
            </Button>
          )}
          <Button asChild variant={user.emailVerified ? 'default' : 'outline'}>
            <Link to="/trang-chu">{t.auth.continue}</Link>
          </Button>
        </div>
      </div>
    </AuthLayout>
  );
}
