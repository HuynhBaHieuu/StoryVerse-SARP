import { zodResolver } from '@hookform/resolvers/zod';
import {
  loginSchema,
  registerSchema,
  type LoginInput,
  type RegisterInput,
} from '@storyverse/shared';
import { Eye, EyeOff } from 'lucide-react';
import { forwardRef, useState, type ReactNode } from 'react';
import { useForm, type FieldError } from 'react-hook-form';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { Logo } from '@/components/layout/Logo';
import { Poster } from '@/components/domain/Poster';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { vi } from '@/i18n/vi';
import { API_URL, ApiError } from '@/lib/api';
import { useAuth } from '@/lib/auth';

const ART = [
  { slug: 'ben-do-cuoi', title: 'Bến Đò Cuối', type: 'SERIES' },
  { slug: 'thanh-pho-khong-ngu-anime', title: 'Thành Phố Không Ngủ', type: 'ANIME' },
  { slug: 'nguoi-gac-hai-dang', title: 'Người Gác Hải Đăng', type: 'BOOK' },
  { slug: 'ky-uc-lam', title: 'Ký Ức Lam', type: 'ANIME' },
  { slug: 'kiem-khach-song-huong', title: 'Kiếm Khách Sông Hương', type: 'MANGA' },
  { slug: 'mua-ha-o-doi-thong', title: 'Mùa Hạ Ở Đồi Thông', type: 'MOVIE' },
] as const;

function AuthLayout({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: ReactNode;
}) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[1fr_1.1fr]">
      <aside className="relative hidden overflow-hidden bg-[#121A2B] lg:block" aria-hidden>
        <div className="absolute -left-10 -top-16 grid w-[130%] rotate-[-8deg] grid-cols-3 gap-5">
          {[...ART, ...ART].map((w, i) => (
            <Poster key={i} work={w} className={i % 3 === 1 ? 'translate-y-16' : ''} />
          ))}
        </div>
        <div className="absolute inset-0 bg-gradient-to-t from-[#121A2B] via-[#121A2B]/70 to-transparent" />
        <p className="absolute inset-x-12 bottom-14 font-display text-4xl font-bold leading-tight text-white text-balance">
          {vi.auth.quote}
        </p>
      </aside>
      <main className="flex flex-col px-5 py-8 sm:px-10">
        <Logo />
        <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center py-10">
          <h1 className="text-4xl font-extrabold">{title}</h1>
          <p className="mt-2 text-ink-muted">{subtitle}</p>
          <div className="mt-8">{children}</div>
        </div>
      </main>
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
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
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

const PasswordInput = forwardRef<HTMLInputElement, React.ComponentProps<typeof Input>>(
  function PasswordInput(props, ref) {
    const [show, setShow] = useState(false);
    return (
      <div className="relative">
        <Input {...props} ref={ref} type={show ? 'text' : 'password'} className="h-11 pr-11" />
        <button
          type="button"
          onClick={() => setShow((s) => !s)}
          className="absolute right-1 top-1/2 grid size-9 -translate-y-1/2 place-items-center rounded-md text-ink-muted hover:text-ink"
          aria-label={show ? vi.auth.hidePassword : vi.auth.showPassword}
        >
          {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
        </button>
      </div>
    );
  },
);

function GoogleButton() {
  const onClick = () => {
    if (import.meta.env.VITE_GOOGLE_AUTH === 'true')
      window.location.href = `${API_URL}/auth/google`;
    else toast(vi.auth.googleUnavailable);
  };
  return (
    <>
      <Button type="button" variant="outline" className="h-11 w-full" onClick={onClick}>
        <svg viewBox="0 0 24 24" className="size-4" aria-hidden>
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
      <div className="my-6 flex items-center gap-3 text-sm text-ink-muted">
        <span className="h-px flex-1 bg-line" />
        {vi.auth.or}
        <span className="h-px flex-1 bg-line" />
      </div>
    </>
  );
}

const useRedirect = () => {
  const location = useLocation();
  return (location.state as { from?: string } | null)?.from ?? '/';
};

export function LoginPage() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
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
      toast.success(vi.auth.welcome(u.displayName));
      navigate(to, { replace: true });
    } catch (e) {
      form.setError('root', {
        message:
          e instanceof ApiError && e.status === 401
            ? vi.errors.invalidCredentials
            : vi.errors.network,
      });
    }
  });

  return (
    <AuthLayout title={vi.auth.loginTitle} subtitle={vi.auth.loginSubtitle}>
      <GoogleButton />
      <form onSubmit={submit} noValidate className="space-y-5">
        <Field id="email" label={vi.auth.email} error={errors.email}>
          <Input
            id="email"
            type="email"
            autoComplete="email"
            className="h-11"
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
        {errors.root && (
          <p role="alert" className="rounded-md bg-cinnabar/10 px-3 py-2 text-sm text-cinnabar">
            {errors.root.message}
          </p>
        )}
        <Button type="submit" className="h-11 w-full" disabled={isSubmitting}>
          {vi.auth.loginCta}
        </Button>
      </form>
      <p className="mt-6 text-sm text-ink-muted">
        {vi.auth.noAccount}{' '}
        <Link to="/dang-ky" className="font-semibold text-lantern hover:underline">
          {vi.nav.register}
        </Link>
      </p>
      <p className="mt-3 text-xs text-ink-muted">{vi.auth.demoAccounts}</p>
    </AuthLayout>
  );
}

export function RegisterPage() {
  const { user, register } = useAuth();
  const navigate = useNavigate();
  const form = useForm<RegisterInput>({
    resolver: zodResolver(registerSchema),
    defaultValues: { displayName: '', email: '', password: '' },
  });
  const { errors, isSubmitting } = form.formState;
  if (user) return <Navigate to="/" replace />;

  const submit = form.handleSubmit(async (values) => {
    try {
      const u = await register(values);
      toast.success(vi.auth.welcome(u.displayName));
      navigate('/kham-pha', { replace: true });
    } catch (e) {
      if (e instanceof ApiError && e.status === 409)
        form.setError('email', { message: 'emailTaken' });
      else form.setError('root', { message: vi.errors.network });
    }
  });

  return (
    <AuthLayout title={vi.auth.registerTitle} subtitle={vi.auth.registerSubtitle}>
      <GoogleButton />
      <form onSubmit={submit} noValidate className="space-y-5">
        <Field id="displayName" label={vi.auth.displayName} error={errors.displayName}>
          <Input
            id="displayName"
            autoComplete="nickname"
            className="h-11"
            aria-invalid={!!errors.displayName}
            {...form.register('displayName')}
          />
        </Field>
        <Field id="email" label={vi.auth.email} error={errors.email}>
          <Input
            id="email"
            type="email"
            autoComplete="email"
            className="h-11"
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
        {errors.root && (
          <p role="alert" className="rounded-md bg-cinnabar/10 px-3 py-2 text-sm text-cinnabar">
            {errors.root.message}
          </p>
        )}
        <Button type="submit" className="h-11 w-full" disabled={isSubmitting}>
          {vi.auth.registerCta}
        </Button>
      </form>
      <p className="mt-6 text-sm text-ink-muted">
        {vi.auth.hasAccount}{' '}
        <Link to="/dang-nhap" className="font-semibold text-lantern hover:underline">
          {vi.nav.login}
        </Link>
      </p>
    </AuthLayout>
  );
}
