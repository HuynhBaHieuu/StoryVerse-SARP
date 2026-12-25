import { Toaster as Sonner } from 'sonner';

export function Toaster() {
  return (
    <Sonner
      theme="dark"
      position="bottom-center"
      className="toaster group"
      offset={{ bottom: 76 }}
      style={
        {
          '--normal-bg': '#1c1d1a',
          '--normal-border': 'rgb(242 242 239 / 0.2)',
          '--normal-text': '#f2f2ef',
        } as React.CSSProperties
      }
      toastOptions={{
        classNames: {
          toast:
            'group toast group-[.toaster]:rounded-xl group-[.toaster]:shadow-[0_20px_50px_-20px_rgb(0_0_0/0.9)]',
          description: 'group-[.toast]:text-muted-foreground',
        },
      }}
    />
  );
}
