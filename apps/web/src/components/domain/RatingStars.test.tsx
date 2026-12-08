import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { RatingStars } from './RatingStars';

describe('RatingStars', () => {
  it('shows a read-only score out of 10', () => {
    render(<RatingStars value={7} />);
    expect(screen.getByRole('img', { name: '7/10' })).toBeInTheDocument();
  });

  it('selects a half-star score on click', async () => {
    const onChange = vi.fn();
    render(<RatingStars value={0} onChange={onChange} label="Chấm điểm" />);
    expect(screen.getAllByRole('radio')).toHaveLength(10);
    await userEvent.click(screen.getByRole('radio', { name: '7 điểm' }));
    expect(onChange).toHaveBeenCalledWith(7);
  });

  it('supports arrow keys within bounds', () => {
    const onChange = vi.fn();
    render(<RatingStars value={10} onChange={onChange} label="Chấm điểm" />);
    const group = screen.getByRole('radiogroup', { name: 'Chấm điểm' });
    fireEvent.keyDown(group, { key: 'ArrowRight' });
    expect(onChange).toHaveBeenLastCalledWith(10);
    fireEvent.keyDown(group, { key: 'ArrowLeft' });
    expect(onChange).toHaveBeenLastCalledWith(9);
  });
});
