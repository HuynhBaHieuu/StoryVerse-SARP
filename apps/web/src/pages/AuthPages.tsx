import { zodResolver } from '@hookform/resolvers/zod';
import { loginSchema, registerSchema, type LoginInput } from '@storyverse/shared';
import { Eye, EyeOff } from 'lucide-react';
import { forwardRef, useRef, useState, type ComponentProps, type ReactNode } from 'react';
import { useForm, type FieldError } from 'react-hook-form';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { toast } from 'sonner';
import { z } from 'zod';
import { FilmBook } from '@/components/domain/FilmBook';
import { CONTAINER } from '@/components/layout/AppShell';
import { Words } from '@/components/layout/Sections';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Arrow, RollText } from '@/components/ui/roll-text';
import { Smoke } from '@/components/ui/smoke';
import { vi } from '@/i18n/vi';
import { API_URL, ApiError } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { useAppear } from '@/lib/motion';
import { cn } from '@/lib/utils';

const FIELD = 'h-12 aria-invalid:border-cinnabar';

const LINK = 'text-ink underline-offset-4 hover:underline';

/**
 * Split sign-in page (after Aakash Mehra's Smoke Login): a book of every film on a small stack of
 * paper, the form beside it. Its cover is drifting smoke, the veil StoryVerse draws over spoilers.
 * Below 1200px the book becomes a band above the form.
 */
function AuthLayout({
  title,
  lead,
  notes,
  children,
}: {
  title: string;
  lead: string;
  notes: ReactNode;
  children: ReactNode;
}) {
  const root = useRef<HTMLDivElement>(null);
  useAppear(root);
  const sheet = 'absolute inset-0 border border-line';
  return (
    <div
      ref={root}
      className={cn(
        CONTAINER,
        'grid gap-10 pb-10 pt-3 desktop:min-h-[calc(100svh-72px)] desktop:grid-cols-[1.08fr_1fr]',
      )}
    >
      <section
        data-appear="media"
        className="relative h-[200px] tablet:h-[280px] desktop:sticky desktop:top-6 desktop:h-[calc(100svh-124px)] desktop:min-h-[420px]"
      >
        <div aria-hidden className={cn(sheet, 'rotate-[-1.2deg] bg-surface-2')} />
        <div aria-hidden className={cn(sheet, 'rotate-[0.8deg] bg-surface')} />
        <FilmBook cover={<Smoke />} title={vi.auth.smokeTitle} />
      </section>
      <section className="flex items-center justify-center desktop:py-10">
        <div className="flex w-full max-w-[400px] flex-col gap-8">
          <header className="flex flex-col gap-3">
            <h1 className="text-[40px] font-bold leading-[1.1] tracking-[-0.045em]">
              <Words text={title} mode="appear" />
            </h1>
            <p data-appear className="text-base text-ink-muted">
              {lead}
            </p>
          </header>
          {children}
          <div data-appear className="flex flex-col gap-1.5 text-center text-sm text-ink-muted">
            {notes}
          </div>
        </div>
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
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className="text-sm font-bold">
        {label}
      </label>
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
        <Input
          {...props}
          ref={ref}
          type={show ? 'text' : 'password'}
          className={cn(FIELD, 'pr-14')}
        />
        <button
          type="button"
          onClick={() => setShow((s) => !s)}
          className="absolute right-1 top-1/2 grid size-11 -translate-y-1/2 place-items-center rounded-full text-ink-muted transition-colors hover:text-ink"
          aria-label={show ? vi.auth.hidePassword : vi.auth.showPassword}
        >
          {show ? <EyeOff className="size-5" /> : <Eye className="size-5" />}
        </button>
      </div>
    );
  },
);

/** The form's buttons, both filled with ink (white on the dark theme): sign in, or Google. */
function Actions({ cta, busy, error }: { cta: string; busy: boolean; error?: string }) {
  const google = () => {
    if (import.meta.env.VITE_GOOGLE_AUTH === 'true')
      window.location.href = `${API_URL}/auth/google`;
    else toast(vi.auth.googleUnavailable);
  };
  return (
    <div className="flex flex-col gap-4">
      {error && (
        <p role="alert" className="text-sm text-cinnabar">
          {error}
        </p>
      )}
      <Button type="submit" size="lg" disabled={busy} className="h-12 w-full text-base">
        <RollText>{cta}</RollText>
        <Arrow />
      </Button>
      <p className="flex items-center gap-3 text-sm text-ink-muted before:h-px before:flex-1 before:bg-line after:h-px after:flex-1 after:bg-line">
        {vi.auth.or}
      </p>
      <Button type="button" size="lg" onClick={google} className="h-12 w-full text-base">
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

  return (
    <AuthLayout
      title={vi.nav.login}
      lead={vi.auth.loginLead}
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
      <form data-appear onSubmit={submit} noValidate className="flex flex-col gap-6">
        <div className="flex flex-col gap-4">
          <Field id="email" label={vi.auth.email} error={errors.email}>
            <Input
              id="email"
              type="email"
              autoComplete="email"
              placeholder={vi.auth.emailPlaceholder}
              className={FIELD}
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

  return (
    <AuthLayout
      title={vi.nav.register}
      lead={vi.auth.registerLead}
      notes={
        <p>
          {vi.auth.hasAccount}{' '}
          <Link to="/dang-nhap" className={LINK}>
            {vi.nav.login}
          </Link>
        </p>
      }
    >
      <form data-appear onSubmit={submit} noValidate className="flex flex-col gap-6">
        <fieldset>
          <legend className="mb-3 text-sm font-bold">{vi.auth.favourite}</legend>
          <div className="flex flex-wrap gap-1.5">
            {FAVOURITES.map(([value, label]) => (
              <label key={value} className="relative flex h-11 items-center px-4">
                <input
                  type="radio"
                  name="favourite"
                  value={value}
                  checked={favourite === value}
                  onChange={() => setFavourite(value!)}
                  className="peer absolute inset-0 cursor-pointer appearance-none rounded-full border border-line bg-background transition-[background-color,border-color] duration-300 ease-[cubic-bezier(0.25,1,0.5,1)] checked:border-ink checked:bg-ink hover:border-ink-muted focus-visible:border-ink-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                />
                <span className="pointer-events-none text-sm font-bold relative transition-colors duration-300 peer-checked:text-background">
                  {label}
                </span>
              </label>
            ))}
          </div>
        </fieldset>
        <div className="flex flex-col gap-4">
          <Field id="displayName" label={vi.auth.displayName} error={errors.displayName}>
            <Input
              id="displayName"
              autoComplete="nickname"
              placeholder={vi.auth.namePlaceholder}
              className={FIELD}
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
              className={FIELD}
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
