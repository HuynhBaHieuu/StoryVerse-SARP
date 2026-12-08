import { isReviewHidden } from './visibility';

describe('isReviewHidden', () => {
  it('hides plot reviews from guests but shows milestone-0 impressions', () => {
    expect(isReviewHidden(3, null)).toBe(true);
    expect(isReviewHidden(0, null)).toBe(false);
  });

  it('treats a viewer with no progress like a guest', () => {
    expect(isReviewHidden(1, { currentOrderIndex: 0, status: 'WANT' })).toBe(true);
  });

  it('shows a review at exactly the viewer progress', () => {
    expect(isReviewHidden(5, { currentOrderIndex: 5, status: 'IN_PROGRESS' })).toBe(false);
  });

  it('hides a review beyond the viewer progress', () => {
    expect(isReviewHidden(6, { currentOrderIndex: 5, status: 'IN_PROGRESS' })).toBe(true);
  });

  it('shows everything to viewers who completed the work', () => {
    expect(isReviewHidden(99, { currentOrderIndex: 0, status: 'COMPLETED' })).toBe(false);
  });

  it('keeps dropped viewers at the point they stopped', () => {
    expect(isReviewHidden(4, { currentOrderIndex: 3, status: 'DROPPED' })).toBe(true);
  });

  it('always shows authors their own review', () => {
    expect(isReviewHidden(10, null, true)).toBe(false);
  });
});
