import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { RollText } from './roll-text';

describe('RollText', () => {
  it('reads the text once and rolls one span per Vietnamese letter', () => {
    // Decomposed input: "á" arrives as "a" + combining acute and must still be one letter.
    const { container } = render(<RollText>{'Khám phá'.normalize('NFD')}</RollText>);
    expect(screen.getByText('Khám phá'.normalize('NFD'))).toHaveClass('sr-only');
    const letters = container.querySelectorAll('.roll > span');
    expect([...letters].map((l) => l.getAttribute('data-c')).join('')).toBe('Khám phá');
    expect(letters).toHaveLength(8);
    expect(container.querySelector('.roll')).toHaveAttribute('aria-hidden', 'true');
  });
});
