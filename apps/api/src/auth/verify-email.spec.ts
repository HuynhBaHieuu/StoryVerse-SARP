import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import type { User } from '@prisma/client';
import type { PrismaService } from '../prisma/prisma.service';
import { AuthService } from './auth.service';
import type { MailService } from './mail.service';

const SECRET = 'test-access-secret-at-least-32-characters';
const user = { id: 'u1', email: 'a@b.vn', displayName: 'A' } as User;

function setup() {
  const jwt = new JwtService({ secret: SECRET });
  const updateMany = jest.fn().mockResolvedValue({ count: 1 });
  const prisma = { user: { updateMany } } as unknown as PrismaService;
  const sent: string[] = [];
  const mail = {
    send: async (_to: string, _s: string, _h: string, text: string) => void sent.push(text),
  };
  const auth = new AuthService(
    prisma,
    jwt,
    new ConfigService({ JWT_ACCESS_SECRET: SECRET }),
    mail as unknown as MailService,
  );
  return { auth, jwt, updateMany, sent };
}

describe('email verification', () => {
  it('verifies with the mailed token', async () => {
    const { auth, updateMany, sent } = setup();
    await auth.sendVerification(user);
    const token = /token=(\S+)/.exec(sent[0]!)![1]!;
    await auth.verifyEmail(token);
    expect(updateMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: 'u1', email: 'a@b.vn' } }),
    );
  });

  it('rejects an access token as a verification token, and the reverse', async () => {
    const { auth, jwt, sent } = setup();
    const access = await jwt.signAsync({ sub: 'u1', email: 'a@b.vn' });
    await expect(auth.verifyEmail(access)).rejects.toThrow('Invalid or expired');

    await auth.sendVerification(user);
    const token = /token=(\S+)/.exec(sent[0]!)![1]!;
    await expect(jwt.verifyAsync(token)).rejects.toThrow();
  });

  it('rejects when the account email changed since the mail was sent', async () => {
    const { auth, updateMany, sent } = setup();
    await auth.sendVerification(user);
    updateMany.mockResolvedValue({ count: 0 });
    const token = /token=(\S+)/.exec(sent[0]!)![1]!;
    await expect(auth.verifyEmail(token)).rejects.toThrow('Invalid or expired');
  });
});
