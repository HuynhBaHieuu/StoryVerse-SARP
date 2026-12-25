import { z } from 'zod';
import { PROGRESS_STATUSES, WORK_SORTS, WORK_TYPES } from './enums';

/**
 * Validation messages are i18n keys (see apps/web/src/i18n/vi.ts → errors),
 * so the same schema serves the API and the Vietnamese UI.
 */
export const registerSchema = z.object({
  email: z.string().trim().toLowerCase().email('email_invalid'),
  password: z
    .string()
    .min(8, 'password_too_short')
    .regex(/[A-Za-z]/, 'password_needs_letter')
    .regex(/\d/, 'password_needs_digit')
    // bcrypt reads only the first 72 bytes; Vietnamese letters take 2–3 bytes each in UTF-8.
    .refine((s) => new TextEncoder().encode(s).length <= 72, 'password_too_long'),
  displayName: z.string().trim().min(2, 'name_too_short').max(40, 'name_too_long'),
});
export type RegisterInput = z.infer<typeof registerSchema>;

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email('email_invalid'),
  password: z.string().min(1, 'password_required'),
});
export type LoginInput = z.infer<typeof loginSchema>;

export const refreshSchema = z.object({ refreshToken: z.string().min(1) });
export type RefreshInput = z.infer<typeof refreshSchema>;

export const worksQuerySchema = z.object({
  q: z.string().trim().max(100).optional(),
  type: z.enum(WORK_TYPES as [string, ...string[]]).optional(),
  genre: z.string().max(50).optional(),
  year: z.coerce.number().int().min(1900).max(2100).optional(),
  sort: z.enum(WORK_SORTS).default('popular'),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(12),
});
export type WorksQuery = z.input<typeof worksQuerySchema>;

export const updateProgressSchema = z
  .object({
    currentOrderIndex: z.number().int().min(0).optional(),
    status: z.enum(PROGRESS_STATUSES as [string, ...string[]]).optional(),
  })
  .refine((v) => v.currentOrderIndex !== undefined || v.status !== undefined, 'progress_empty');
export type UpdateProgressInput = {
  currentOrderIndex?: number;
  status?: (typeof PROGRESS_STATUSES)[number];
};

export const createReviewSchema = z.object({
  rating: z.number().int().min(1, 'rating_required').max(10),
  content: z.string().trim().min(10, 'review_too_short').max(5000, 'review_too_long'),
  milestoneOrderIndex: z.number().int().min(0).optional(),
});
export type CreateReviewInput = z.infer<typeof createReviewSchema>;
