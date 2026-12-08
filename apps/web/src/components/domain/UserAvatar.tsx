import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { initials } from '@/lib/format';
import { posterPalette } from '@/lib/poster';
import { cn } from '@/lib/utils';

export function UserAvatar({
  name,
  src,
  className,
}: {
  name: string;
  src?: string | null;
  className?: string;
}) {
  const p = posterPalette(name);
  return (
    <Avatar className={cn('size-9', className)}>
      {src && <AvatarImage src={src} alt="" />}
      <AvatarFallback className="text-xs font-bold" style={{ background: p.deep, color: p.light }}>
        {initials(name)}
      </AvatarFallback>
    </Avatar>
  );
}
