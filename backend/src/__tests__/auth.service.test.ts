import { hashPassword, comparePassword } from '../lib/hash';
import { signAccessToken, verifyAccessToken, signRefreshToken, verifyRefreshToken } from '../lib/jwt';
import { generateOTP, getOTPExpiry } from '../lib/otp';

jest.mock('../db/client', () => ({
  db: {
    query: { users: { findFirst: jest.fn() }, otps: { findFirst: jest.fn() }, refresh_tokens: { findMany: jest.fn() } },
    insert: jest.fn(() => ({ values: jest.fn(() => ({ returning: jest.fn() })) })),
    update: jest.fn(() => ({ set: jest.fn(() => ({ where: jest.fn(() => ({ returning: jest.fn() })) })) })),
  },
}));

jest.mock('../lib/mailer', () => ({ sendOTPEmail: jest.fn() }));

describe('Hash utilities', () => {
  it('hashes and verifies a password', async () => {
    const plain = 'MyPassword123!';
    const hash = await hashPassword(plain);
    expect(hash).not.toBe(plain);
    expect(await comparePassword(plain, hash)).toBe(true);
    expect(await comparePassword('wrong', hash)).toBe(false);
  });
});

describe('JWT utilities', () => {
  const payload = { sub: 'user-uuid-123', role: 'admin', email: 'admin@school.com' };

  it('signs and verifies access token', () => {
    const token = signAccessToken(payload);
    expect(typeof token).toBe('string');
    const decoded = verifyAccessToken(token);
    expect(decoded.sub).toBe(payload.sub);
    expect(decoded.role).toBe(payload.role);
  });

  it('signs and verifies refresh token', () => {
    const token = signRefreshToken(payload);
    const decoded = verifyRefreshToken(token);
    expect(decoded.email).toBe(payload.email);
  });

  it('throws on invalid token', () => {
    expect(() => verifyAccessToken('invalid.token.here')).toThrow();
  });
});

describe('OTP utilities', () => {
  it('generates a 6-digit OTP', () => {
    const otp = generateOTP();
    expect(otp).toHaveLength(6);
    expect(Number.isInteger(parseInt(otp))).toBe(true);
  });

  it('returns a future expiry date', () => {
    const expiry = getOTPExpiry(10);
    expect(expiry.getTime()).toBeGreaterThan(Date.now());
  });
});

describe('Auth service — register', () => {
  it('throws 409 when email already exists', async () => {
    const { db } = require('../db/client');
    db.query.users.findFirst.mockResolvedValue({ id: 'existing-id', email: 'test@test.com' });

    const { register } = require('../modules/auth/auth.service');
    await expect(register({
      first_name: 'John', last_name: 'Doe', email: 'test@test.com',
      password: 'Password1!', role: 'student',
    })).rejects.toMatchObject({ status: 409, code: 'EMAIL_EXISTS' });
  });

  it('creates user when email is new', async () => {
    const { db } = require('../db/client');
    db.query.users.findFirst.mockResolvedValue(null);
    db.insert.mockReturnValue({
      values: jest.fn().mockReturnValue({
        returning: jest.fn().mockResolvedValue([{
          id: 'new-uuid', first_name: 'Jane', last_name: 'Doe',
          email: 'jane@test.com', role: 'student', status: 'active', created_at: new Date(),
        }]),
      }),
    });

    const { register } = require('../modules/auth/auth.service');
    const user = await register({
      first_name: 'Jane', last_name: 'Doe', email: 'jane@test.com',
      password: 'Password1!', role: 'student',
    });
    expect(user.email).toBe('jane@test.com');
    expect(user).not.toHaveProperty('password_hash');
  });
});

describe('Auth service — login', () => {
  it('throws 401 for non-existent user', async () => {
    const { db } = require('../db/client');
    db.query.users.findFirst.mockResolvedValue(null);

    const { login } = require('../modules/auth/auth.service');
    await expect(login({ email: 'nobody@test.com', password: 'Password1!' }))
      .rejects.toMatchObject({ status: 401, code: 'INVALID_CREDENTIALS' });
  });

  it('throws 403 for suspended user', async () => {
    const { db } = require('../db/client');
    db.query.users.findFirst.mockResolvedValue({
      id: 'uid', email: 'x@x.com', password_hash: 'hash', status: 'suspended', role: 'student',
    });

    const { login } = require('../modules/auth/auth.service');
    await expect(login({ email: 'x@x.com', password: 'Password1!' }))
      .rejects.toMatchObject({ status: 403, code: 'ACCOUNT_SUSPENDED' });
  });
});
