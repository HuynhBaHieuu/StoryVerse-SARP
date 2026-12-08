import { cn } from './utils';

it('lets shadow-none override the custom poster shadow', () => {
  expect(cn('shadow-poster', 'shadow-none')).toBe('shadow-none');
});
