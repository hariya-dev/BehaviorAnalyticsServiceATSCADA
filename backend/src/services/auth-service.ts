import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import prisma from '../config/database';

const JWT_SECRET = process.env.JWT_SECRET || 'default-dev-secret';
const TOKEN_EXPIRY = '24h';

export interface LoginResult {
  token: string;
}

/** Validate credentials and return a signed JWT token. */
export async function login(username: string, password: string): Promise<LoginResult> {
  const user = await prisma.user.findUnique({ where: { username } });

  if (!user) {
    throw new AuthError('Invalid credentials');
  }

  const passwordValid = await bcrypt.compare(password, user.passwordHash);
  if (!passwordValid) {
    throw new AuthError('Invalid credentials');
  }

  const token = jwt.sign(
    { userId: user.id, username: user.username },
    JWT_SECRET,
    { expiresIn: TOKEN_EXPIRY },
  );

  return { token };
}

/** Verify a JWT token and return the decoded payload. */
export function verifyToken(token: string): { userId: number; username: string } {
  try {
    const decoded = jwt.verify(token, JWT_SECRET) as { userId: number; username: string };
    return decoded;
  } catch {
    throw new AuthError('Invalid or expired token');
  }
}

/** Change user password — requires current password verification. */
export async function changePassword(
  userId: number,
  currentPassword: string,
  newPassword: string,
): Promise<void> {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw new AuthError('User not found');

  const valid = await bcrypt.compare(currentPassword, user.passwordHash);
  if (!valid) throw new AuthError('Mật khẩu hiện tại không đúng');

  if (newPassword.length < 6) {
    throw new AuthError('Mật khẩu mới phải có ít nhất 6 ký tự');
  }

  const hash = await bcrypt.hash(newPassword, 10);
  await prisma.user.update({
    where: { id: userId },
    data: { passwordHash: hash },
  });
}

/** Custom error class for authentication failures. */
export class AuthError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'AuthError';
  }
}
