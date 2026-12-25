import {
  BarChart3,
  BookMarked,
  Crown,
  LayoutDashboard,
  Library,
  LogOut,
  MessageCircle,
  NotebookPen,
  Settings,
  User,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { UserAvatar } from '@/components/domain/UserAvatar';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import * as t from '@/i18n/app';
import { vi } from '@/i18n/vi';
import { useAuth } from '@/lib/auth';
import { useMode } from '@/lib/mode';

export function UserMenu({ onMessages }: { onMessages: () => void }) {
  const { user, logout } = useAuth();
  const { mode } = useMode();
  const navigate = useNavigate();
  if (!user) return null;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          className="rounded-full ring-1 ring-line-strong transition-shadow duration-200 hover:ring-2 hover:ring-lantern/60 data-[state=open]:ring-2 data-[state=open]:ring-lantern"
          aria-label={vi.nav.account}
          data-testid="user-menu"
        >
          <UserAvatar name={user.displayName} src={user.avatarUrl} className="size-9" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" sideOffset={10} className="w-64">
        <DropdownMenuLabel className="flex items-center gap-3 px-2.5 py-2 font-normal">
          <UserAvatar name={user.displayName} src={user.avatarUrl} className="size-10" />
          <span className="min-w-0">
            <span className="block truncate font-semibold">{user.displayName}</span>
            <span className="block truncate text-xs text-ink-muted">{user.email}</span>
          </span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={() => navigate('/ho-so')}>
          <User /> {t.nav.profile}
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => navigate('/thu-vien')}>
          <Library /> {t.nav.library}
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => navigate('/ho-so?tab=nhat-ky')}>
          <NotebookPen /> {t.nav.diary[mode]}
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => navigate('/ho-so?tab=thong-ke')}>
          <BarChart3 /> {t.nav.stats}
        </DropdownMenuItem>
        {mode === 'book' && (
          <DropdownMenuItem onSelect={() => navigate('/tu-sach')}>
            <BookMarked /> {t.nav.shelf}
          </DropdownMenuItem>
        )}
        <DropdownMenuItem onSelect={onMessages} className="tablet:hidden">
          <MessageCircle /> {t.nav.messages}
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={() => navigate('/premium')}>
          <Crown className="text-gold!" /> {t.nav.premium}
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => navigate('/cai-dat')}>
          <Settings /> {t.nav.settings}
        </DropdownMenuItem>
        {user.role === 'ADMIN' && (
          <DropdownMenuItem onSelect={() => navigate('/admin')}>
            <LayoutDashboard /> {t.nav.admin}
          </DropdownMenuItem>
        )}
        <DropdownMenuSeparator />
        <DropdownMenuItem
          onSelect={() => {
            logout();
            toast(vi.auth.loggedOut);
            navigate('/');
          }}
        >
          <LogOut /> {t.nav.logout}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
