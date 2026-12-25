import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import type { User } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import type { PrismaService } from '../prisma/prisma.service';
import { AuthService } from './auth.service';
import type { MailService } from './mail.service';

const update = jest.fn().mockResolvedValue({});

function setup(user: Partial<User> | null) {
  const prisma = {
    user: { findUnique: jest.fn().mockResolvedValue(user), update },
  } as unknown as PrismaService;
  return new AuthService(prisma, new JwtService(), new ConfigService(), {} as MailService);
}

describe('validateCredentials', () => {
  it('accepts the right password and rejects a wrong one', async () => {
    const user = { id: 'u1', passwordHash: await bcrypt.hash('abc12345', 4) };
    expect(await setup(user).validateCredentials('a@b.vn', 'abc12345')).toBe(user);
    expect(await setup(user).validateCredentials('a@b.vn', 'wrong123')).toBeNull();
  });

  it('runs bcrypt for an unknown email, so timing does not reveal accounts', async () => {
    const auth = setup(null);
    await auth.validateCredentials('warm@up.vn', 'x'); // the dummy hash is computed once
    const t = Date.now();
    expect(await auth.validateCredentials('nobody@b.vn', 'abc12345')).toBeNull();
    expect(Date.now() - t).toBeGreaterThan(20); // bcrypt cost 12 takes ~200 ms; a bare return ~0
  });

  it('rehashes a lower-cost hash at the current cost after a successful sign-in', async () => {
    update.mockClear();
    const user = { id: 'u1', passwordHash: await bcrypt.hash('abc12345', 4) };
    await setup(user).validateCredentials('a@b.vn', 'abc12345');
    await new Promise((r) => setTimeout(r, 1500)); // the rehash runs in the background
    const { passwordHash } = update.mock.calls[0][0].data;
    expect(bcrypt.getRounds(passwordHash)).toBe(12);
    expect(await bcrypt.compare('abc12345', passwordHash)).toBe(true);
  });

  it('never lets the dummy password into an account without one (Google-only)', async () => {
    const auth = setup({ id: 'u1', passwordHash: null });
    expect(await auth.validateCredentials('g@b.vn', 'storyverse-no-such-account')).toBeNull();
  });
});
