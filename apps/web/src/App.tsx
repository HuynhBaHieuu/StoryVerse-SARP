import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { lazy, Suspense, type ReactNode } from 'react';
import { createBrowserRouter, Navigate, RouterProvider, useLocation } from 'react-router-dom';
import { AppShell } from '@/components/layout/AppShell';
import { Toaster } from '@/components/ui/sonner';
import { TooltipProvider } from '@/components/ui/tooltip';
import { ApiError } from '@/lib/api';
import { AuthProvider, useAuth } from '@/lib/auth';
import { ModeProvider } from '@/lib/mode';
import { ThemeProvider } from '@/lib/theme';
import { ErrorPage, NotFoundPage } from '@/pages/SystemPages';

const HomePage = lazy(() => import('@/pages/HomePage'));
const AppHomePage = lazy(() => import('@/pages/AppHomePage'));
const WorkDetailPage = lazy(() => import('@/pages/work/WorkDetailPage'));
const ForgotPasswordPage = lazy(() =>
  import('@/pages/AuthPages').then((m) => ({ default: m.ForgotPasswordPage })),
);
const VerifyEmailPage = lazy(() =>
  import('@/pages/AuthPages').then((m) => ({ default: m.VerifyEmailPage })),
);
const LoginPage = lazy(() => import('@/pages/AuthPages').then((m) => ({ default: m.LoginPage })));
const RegisterPage = lazy(() =>
  import('@/pages/AuthPages').then((m) => ({ default: m.RegisterPage })),
);
const LibraryPage = lazy(() => import('@/pages/LibraryPage'));
const ProfilePage = lazy(() => import('@/pages/ProfilePage'));
const CommunityPage = lazy(() => import('@/pages/CommunityPage'));
const ShelfPage = lazy(() => import('@/pages/ShelfPage'));
const SeriesPage = lazy(() => import('@/pages/SeriesPage'));
const ImageReaderPage = lazy(() => import('@/pages/ImageReaderPage'));
const EpubReaderPage = lazy(() => import('@/pages/EpubReaderPage'));
const PlayerPage = lazy(() => import('@/pages/PlayerPage'));
const SettingsPage = lazy(() => import('@/pages/SettingsPage'));
const NotificationsPage = lazy(() => import('@/pages/NotificationsPage'));
const PricingPage = lazy(() => import('@/pages/PricingPage'));
const GuidelinesPage = lazy(() => import('@/pages/GuidelinesPage'));
const ReaderPage = lazy(() => import('@/pages/ReaderPage'));
const MaintenancePage = lazy(() =>
  import('@/pages/SystemPages').then((m) => ({ default: m.MaintenancePage })),
);
const AdminLayout = lazy(() => import('@/pages/admin/AdminLayout'));
const AdminDashboard = lazy(() =>
  import('@/pages/admin/AdminPages').then((m) => ({ default: m.AdminDashboard })),
);
const AdminUsers = lazy(() =>
  import('@/pages/admin/AdminPages').then((m) => ({ default: m.AdminUsers })),
);
const AdminReports = lazy(() =>
  import('@/pages/admin/AdminPages').then((m) => ({ default: m.AdminReports })),
);
const AdminWorks = lazy(() =>
  import('@/pages/admin/AdminPages').then((m) => ({ default: m.AdminWorks })),
);

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      // Do not retry client errors (404, 401…); retry network/server errors twice.
      retry: (count, err) =>
        !(err instanceof ApiError && err.status >= 400 && err.status < 500) && count < 2,
    },
  },
});

function RequireAuth({ children }: { children: ReactNode }) {
  const { user, isLoading } = useAuth();
  const location = useLocation();
  if (isLoading) return <div className="min-h-[60vh]" />;
  if (!user) return <Navigate to="/dang-nhap" replace state={{ from: location.pathname }} />;
  return children;
}

const lazyPage = (node: ReactNode) => (
  <Suspense fallback={<div className="min-h-[70vh]" />}>{node}</Suspense>
);

function Crash(): never {
  throw new Error('Demo error page');
}

const router = createBrowserRouter([
  {
    element: <AppShell />,
    errorElement: <ErrorPage />,
    children: [
      { index: true, element: lazyPage(<HomePage />) },
      { path: 'trang-chu', element: lazyPage(<AppHomePage />) },
      // Discovery was removed; its old addresses land on the app home.
      { path: 'kham-pha', element: <Navigate to="/trang-chu" replace /> },
      { path: 'tac-pham/:slug', element: lazyPage(<WorkDetailPage />) },
      {
        path: 'thu-vien',
        element: lazyPage(
          <RequireAuth>
            <LibraryPage />
          </RequireAuth>,
        ),
      },
      {
        path: 'ho-so',
        element: lazyPage(
          <RequireAuth>
            <ProfilePage />
          </RequireAuth>,
        ),
      },
      { path: 'cong-dong', element: lazyPage(<CommunityPage />) },
      // The feed moved into Community; old links keep working.
      { path: 'bang-tin', element: <Navigate to="/cong-dong" replace /> },
      {
        path: 'thong-bao',
        element: lazyPage(
          <RequireAuth>
            <NotificationsPage />
          </RequireAuth>,
        ),
      },
      {
        path: 'tu-sach',
        element: lazyPage(
          <RequireAuth>
            <ShelfPage />
          </RequireAuth>,
        ),
      },
      {
        path: 'tu-sach/bo/:id',
        element: lazyPage(
          <RequireAuth>
            <SeriesPage />
          </RequireAuth>,
        ),
      },
      {
        path: 'cai-dat',
        element: lazyPage(
          <RequireAuth>
            <SettingsPage />
          </RequireAuth>,
        ),
      },
      { path: 'premium', element: lazyPage(<PricingPage />) },
      { path: 'quy-tac', element: lazyPage(<GuidelinesPage />) },
      { path: 'dang-nhap', element: lazyPage(<LoginPage />) },
      { path: 'quen-mat-khau', element: lazyPage(<ForgotPasswordPage />) },
      { path: 'xac-minh-email', element: lazyPage(<VerifyEmailPage />) },
      { path: 'dang-ky', element: lazyPage(<RegisterPage />) },
      { path: 'loi', element: <Crash /> },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
  {
    path: 'doc/:bookId',
    element: lazyPage(
      <RequireAuth>
        <ReaderPage />
      </RequireAuth>,
    ),
    errorElement: <ErrorPage />,
  },
  {
    path: 'doc-anh/:id',
    element: lazyPage(
      <RequireAuth>
        <ImageReaderPage />
      </RequireAuth>,
    ),
    errorElement: <ErrorPage />,
  },
  {
    path: 'doc-sach/:id',
    element: lazyPage(
      <RequireAuth>
        <EpubReaderPage />
      </RequireAuth>,
    ),
    errorElement: <ErrorPage />,
  },
  { path: 'xem/:slug', element: lazyPage(<PlayerPage />), errorElement: <ErrorPage /> },
  { path: 'bao-tri', element: lazyPage(<MaintenancePage />) },
  {
    path: 'admin',
    element: lazyPage(
      <RequireAuth>
        <AdminLayout />
      </RequireAuth>,
    ),
    errorElement: <ErrorPage />,
    children: [
      { index: true, element: lazyPage(<AdminDashboard />) },
      { path: 'nguoi-dung', element: lazyPage(<AdminUsers />) },
      { path: 'bao-cao', element: lazyPage(<AdminReports />) },
      { path: 'tac-pham', element: lazyPage(<AdminWorks />) },
    ],
  },
]);

export function App() {
  return (
    <ThemeProvider>
      <QueryClientProvider client={queryClient}>
        <AuthProvider>
          <ModeProvider>
            <TooltipProvider delayDuration={300}>
              <RouterProvider router={router} future={{ v7_startTransition: true }} />
              <Toaster />
            </TooltipProvider>
          </ModeProvider>
        </AuthProvider>
      </QueryClientProvider>
    </ThemeProvider>
  );
}
