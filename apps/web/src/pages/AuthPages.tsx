import { zodResolver } from '@hookform/resolvers/zod';
import { loginSchema, registerSchema, type LoginInput } from '@storyverse/shared';
import {
  Compass,
  Eye,
  EyeOff,
  ListChecks,
  MonitorSmartphone,
  ShieldCheck,
  Users,
  type LucideIcon,
} from 'lucide-react';
import { forwardRef, useRef, useState, type ComponentProps, type ReactNode } from 'react';
import { useForm, type FieldError } from 'react-hook-form';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { toast } from 'sonner';
import { z } from 'zod';
import { CONTAINER } from '@/components/layout/AppShell';
import { IconTile, PageIntro } from '@/components/layout/Sections';
import { Button } from '@/components/ui/button';
import { Arrow, RollText } from '@/components/ui/roll-text';
import { vi } from '@/i18n/vi';
import { API_URL, ApiError } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { useAppear } from '@/lib/motion';
import { cn } from '@/lib/utils';

/** Draper's contact-form input: large medium-weight text over a hairline that turns ink on focus. */
const LINE_INPUT =
  'h-[60px] w-full rounded-none border-0 border-b border-line bg-transparent pb-[18px] pt-3.5 text-[24px] font-medium leading-[1.08] tracking-[-0.03em] text-ink outline-none transition-colors duration-300 placeholder:text-ink-muted focus:border-ink aria-invalid:border-cinnabar tablet:h-[68px] tablet:text-[28px] desktop:text-[30px]';

/** Step tiles in the oxblood, teal ink and ochre poster palettes. */
const TONES = [0, 3, 2];

const LINK = 'text-ink transition-colors duration-200 hover:text-ink-muted';

/**
 * Draper's contact page: giant heading and two-tone intro, then the form on the right and a
 * sticky "what happens next" column on the left (after the form below 1200px).
 */
function AuthLayout({
  title,
  lead,
  strong,
  next,
  steps,
  notes,
  children,
}: {
  title: string;
  lead: string;
  strong: string;
  next: string;
  steps: [LucideIcon, string][];
  notes: ReactNode;
  children: ReactNode;
}) {
  const root = useRef<HTMLDivElement>(null);
  useAppear(root);
  return (
    <div ref={root} className={CONTAINER}>
      <PageIntro title={title} lead={lead} strong={strong} />
      <section className="grid gap-y-[60px] pb-[60px] tablet:gap-y-20 tablet:pb-20 desktop:grid-cols-[minmax(0,517fr)_minmax(0,803fr)] desktop:gap-x-10 desktop:pb-[150px]">
        {children}
        <aside
          data-appear
          className="flex flex-col gap-5 border-t border-line pt-[60px] desktop:sticky desktop:top-[110px] desktop:order-first desktop:gap-7 desktop:self-start desktop:border-t-0 desktop:pt-0"
        >
          <h2 className="type-title max-w-[420px]">{next}</h2>
          <ol className="max-w-[420px] divide-y divide-line border-y border-line">
            {steps.map(([Icon, text], i) => (
              <li key={text} className="flex items-center gap-5 py-4">
                <IconTile icon={Icon} tone={TONES[i % TONES.length]!} className="size-14" />
                <span className="type-body">{text}</span>
              </li>
            ))}
          </ol>
          <div className="type-body flex max-w-[420px] flex-col gap-2 text-ink-muted">{notes}</div>
        </aside>
      </section>
    </div>
  );
}

function Field({
  id,
  label,
  error,
  hint,
  children,
}: {
  id: string;
  label: string;
  error?: FieldError;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="type-body text-ink-muted">
        {label}
      </label>
      {children}
      {error ? (
        <p id={`${id}-error`} className="pt-1.5 text-base text-cinnabar">
          {vi.errors[error.message ?? ''] ?? error.message}
        </p>
      ) : (
        hint && <p className="pt-1.5 text-base text-ink-muted">{hint}</p>
      )}
    </div>
  );
}

const PasswordInput = forwardRef<HTMLInputElement, ComponentProps<'input'>>(
  function PasswordInput(props, ref) {
    const [show, setShow] = useState(false);
    return (
      <div className="relative">
        <input
          {...props}
          ref={ref}
          type={show ? 'text' : 'password'}
          className={cn(LINE_INPUT, 'pr-12')}
        />
        <button
          type="button"
          onClick={() => setShow((s) => !s)}
          className="absolute right-0 top-1/2 grid size-11 -translate-y-1/2 place-items-center rounded-full text-ink-muted transition-colors hover:text-ink"
          aria-label={show ? vi.auth.hidePassword : vi.auth.showPassword}
        >
          {show ? <EyeOff className="size-5" /> : <Eye className="size-5" />}
        </button>
      </div>
    );
  },
);

/** The form's buttons: the primary pill with the letter roll and arrow, Google as an outline pill. */
function Actions({ cta, busy, error }: { cta: string; busy: boolean; error?: string }) {
  const google = () => {
    if (import.meta.env.VITE_GOOGLE_AUTH === 'true')
      window.location.href = `${API_URL}/auth/google`;
    else toast(vi.auth.googleUnavailable);
  };
  return (
    <div className="flex flex-col gap-5">
      {error && (
        <p role="alert" className="type-body text-cinnabar">
          {error}
        </p>
      )}
      <div className="flex flex-wrap gap-3">
        <Button type="submit" size="lg" disabled={busy}>
          <RollText>{cta}</RollText>
          <Arrow />
        </Button>
        <Button type="button" variant="outline" size="lg" onClick={google}>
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
          <RollText>{vi.auth.google}</RollText>
        </Button>
      </div>
    </div>
  );
}

const useRedirect = () => {
  const location = useLocation();
  return (location.state as { from?: string } | null)?.from ?? '/';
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
      const status = e instanceof ApiError ? e.status : 0;
      form.setError('root', {
        message:
          status === 401
            ? vi.errors.invalidCredentials
            : status === 429
              ? vi.errors.tooManyAttempts
              : vi.errors.network,
      });
    }
  });

  const [devices, veil, feed] = vi.auth.loginSteps;
  return (
    <AuthLayout
      title={vi.nav.login}
      lead={vi.auth.loginLead}
      strong={vi.auth.loginStrong}
      next={vi.auth.loginNext}
      steps={[
        [MonitorSmartphone, devices],
        [ShieldCheck, veil],
        [Users, feed],
      ]}
      notes={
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
      <form data-appear onSubmit={submit} noValidate className="flex flex-col gap-12 tablet:gap-16">
        <div className="flex flex-col gap-7">
          <Field id="email" label={vi.auth.email} error={errors.email}>
            <input
              id="email"
              type="email"
              autoComplete="email"
              placeholder={vi.auth.emailPlaceholder}
              className={LINE_INPUT}
              aria-invalid={!!errors.email}
              {...form.register('email')}
            />
          </Field>
          <Field id="password" label={vi.auth.password} error={errors.password}>
            <PasswordInput
              id="password"
              autoComplete="current-password"
              aria-invalid={!!errors.password}
              {...form.register('password')}
            />
          </Field>
        </div>
        <Actions cta={vi.auth.loginCta} busy={isSubmitting} error={errors.root?.message} />
      </form>
    </AuthLayout>
  );
}

const FAVOURITES = [...Object.entries(vi.workTypes), ['', vi.auth.notSure]];

// Web only: no password reset yet, so a typo at sign-up would lock the account out.
const registerFormSchema = registerSchema
  .extend({ confirmPassword: z.string() })
  .refine((v) => v.password === v.confirmPassword, {
    message: 'password_mismatch',
    path: ['confirmPassword'],
  });
type RegisterForm = z.infer<typeof registerFormSchema>;

export function RegisterPage() {
  const { user, register } = useAuth();
  // The medium picked here opens Browse already filtered to it once the account exists.
  const [favourite, setFavourite] = useState('');
  const form = useForm<RegisterForm>({
    resolver: zodResolver(registerFormSchema),
    defaultValues: { displayName: '', email: '', password: '', confirmPassword: '' },
  });
  const { errors, isSubmitting } = form.formState;
  if (user)
    return <Navigate to={favourite ? `/kham-pha?type=${favourite}` : '/kham-pha'} replace />;

  // The API rejects unknown fields, so confirmPassword stays here.
  const submit = form.handleSubmit(async ({ confirmPassword: _, ...values }) => {
    try {
      const u = await register(values);
      toast.success(vi.auth.welcome(u.displayName)); // <Navigate> above redirects once `user` is set
    } catch (e) {
      if (e instanceof ApiError && e.status === 409)
        form.setError('email', { message: 'emailTaken' });
      else
        form.setError('root', {
          message:
            e instanceof ApiError && e.status === 429
              ? vi.errors.tooManyAttempts
              : vi.errors.network,
        });
    }
  });

  const [explore, track, safe] = vi.auth.registerSteps;
  return (
    <AuthLayout
      title={vi.nav.register}
      lead={vi.auth.registerLead}
      strong={vi.auth.registerStrong}
      next={vi.auth.registerNext}
      steps={[
        [Compass, explore],
        [ListChecks, track],
        [ShieldCheck, safe],
      ]}
      notes={
        <p>
          {vi.auth.hasAccount}{' '}
          <Link to="/dang-nhap" className={LINK}>
            {vi.nav.login}
          </Link>
        </p>
      }
    >
      <form data-appear onSubmit={submit} noValidate className="flex flex-col gap-12 tablet:gap-16">
        <fieldset>
          <legend className="type-title mb-5">{vi.auth.favourite}</legend>
          <div className="flex flex-wrap gap-2">
            {FAVOURITES.map(([value, label]) => (
              <label key={value} className="relative flex h-[46px] items-center px-[18px]">
                <input
                  type="radio"
                  name="favourite"
                  value={value}
                  checked={favourite === value}
                  onChange={() => setFavourite(value!)}
                  className="peer absolute inset-0 cursor-pointer appearance-none rounded-full border border-line bg-background transition-[background-color,border-color] duration-300 ease-[cubic-bezier(0.25,1,0.5,1)] checked:border-ink checked:bg-ink hover:border-ink-muted focus-visible:border-ink-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                />
                <span className="type-body pointer-events-none relative transition-colors duration-300 peer-checked:text-background">
                  {label}
                </span>
              </label>
            ))}
          </div>
        </fieldset>
        <div className="flex flex-col gap-7">
          <Field id="displayName" label={vi.auth.displayName} error={errors.displayName}>
            <input
              id="displayName"
              autoComplete="nickname"
              placeholder={vi.auth.namePlaceholder}
              className={LINE_INPUT}
              aria-invalid={!!errors.displayName}
              {...form.register('displayName')}
            />
          </Field>
          <Field id="email" label={vi.auth.email} error={errors.email}>
            <input
              id="email"
              type="email"
              autoComplete="email"
              placeholder={vi.auth.emailPlaceholder}
              className={LINE_INPUT}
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
          <Field
            id="confirmPassword"
            label={vi.auth.confirmPassword}
            error={errors.confirmPassword}
          >
            <PasswordInput
              id="confirmPassword"
              autoComplete="new-password"
              aria-invalid={!!errors.confirmPassword}
              {...form.register('confirmPassword')}
            />
          </Field>
        </div>
        <Actions cta={vi.auth.registerCta} busy={isSubmitting} error={errors.root?.message} />
      </form>
    </AuthLayout>
  );
}
