import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { SpoilerBlur } from './SpoilerBlur';

function Harness({ onReveal }: { onReveal: () => void }) {
  const [hidden, setHidden] = useState(true);
  return (
    <SpoilerBlur
      hidden={hidden}
      milestoneLabel="S2E5"
      onReveal={async () => {
        onReveal();
        setHidden(false);
      }}
    >
      <p>Người lạ chính là con trai ông Tư</p>
    </SpoilerBlur>
  );
}

describe('SpoilerBlur', () => {
  it('never renders the hidden text, only the milestone it covers', () => {
    render(<Harness onReveal={() => {}} />);
    expect(screen.getByText('Có nội dung tới S2E5')).toBeInTheDocument();
    expect(screen.queryByText(/con trai ông Tư/)).not.toBeInTheDocument();
  });

  it('reveals the content when the reader opts in', async () => {
    const onReveal = vi.fn();
    render(<Harness onReveal={onReveal} />);
    await userEvent.click(screen.getByRole('button', { name: /Hiện nội dung/ }));
    expect(onReveal).toHaveBeenCalledOnce();
    expect(await screen.findByText(/con trai ông Tư/)).toBeInTheDocument();
  });
});
