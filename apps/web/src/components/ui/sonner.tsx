import { Toaster as Sonner } from 'sonner';

export function Toaster() {
  return (
    <Sonner
      theme="dark"
      position="bottom-center"
      className="toaster group"
      offset={{ bottom: 76 }}
      toastOptions={{
        classNames: {
          toast:
            'group toast group-[.toaster]:glass group-[.toaster]:rounded-xl group-[.toaster]:text-foreground',
          description: 'group-[.toast]:text-muted-foreground',
        },
      }}
    />
  );
}
