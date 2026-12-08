import { clsx, type ClassValue } from 'clsx';
import { extendTailwindMerge } from 'tailwind-merge';

// Teach tailwind-merge our custom shadow token so `shadow-none` can override `shadow-poster`.
const twMerge = extendTailwindMerge({
  extend: { classGroups: { shadow: [{ shadow: ['poster'] }] } },
});

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
