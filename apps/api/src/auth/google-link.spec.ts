import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import type { User } from '@prisma/client';
import type { PrismaService } from '../prisma/prisma.service';
import { AuthService } from './auth.service';
import type { MailService } from './mail.service';

function setup(existing: Partial<User>) {
  const update = jest.fn().mockImplementation(({ data }) => ({ ...existing, ...data }));
  const revoke = jest.fn().mockResolvedValue({ count: 1 });
  const prisma = {
    user: { findFirst: jest.fn().mockResolvedValue({ id: 'u1', ...existing }), update },
    refreshToken: { updateMany: revoke },
  } as unknown as PrismaService;
  const auth = new AuthService(prisma, new JwtService(), new ConfigService(), {} as MailService);
  return { auth, update, revoke };
}

describe('linking Google to an existing account', () => {
  it('drops the password and sessions of an unverified (possibly squatted) account', async () => {
    const { auth, update, revoke } = setup({ passwordHash: 'x', emailVerifiedAt: null });
    await auth.upsertGoogleUser('g1', 'Victim@Gmail.com', 'Victim');
    expect(update.mock.calls[0][0].data).toMatchObject({
      googleId: 'g1',
      passwordHash: null,
      displayName: 'Victim',
    });
    expect(revoke).toHaveBeenCalledWith(
      expect.objectContaining({ where: { userId: 'u1', revokedAt: null } }),
    );
  });

  it('keeps the password of a verified account', async () => {
    const { auth, update, revoke } = setup({ passwordHash: 'x', emailVerifiedAt: new Date() });
    await auth.upsertGoogleUser('g1', 'owner@gmail.com', 'Owner');
    expect(update.mock.calls[0][0].data).not.toHaveProperty('passwordHash');
    expect(revoke).not.toHaveBeenCalled();
  });
});
