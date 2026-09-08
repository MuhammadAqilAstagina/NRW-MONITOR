import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('bcryptjs', () => ({
  hash: vi.fn(),
  compare: vi.fn(),
  default: {
    hash: vi.fn(),
    compare: vi.fn(),
  },
}));

vi.mock('../../lib/prisma', () => {
  const mockPrisma = {
    user: {
      findUnique: vi.fn(),
      create: vi.fn(),
      update: vi.fn(),
    },
    session: {
      create: vi.fn(),
      findFirst: vi.fn(),
      update: vi.fn(),
    },
  };
  return { default: mockPrisma };
});

describe('auth.service', () => {
  const getAuthService = async () => {
    const module = await import('../../services/auth.service');
    return module;
  };

  it('should export hasRole function', async () => {
    const { hasRole } = await import('../../services/auth.service');
    expect(typeof hasRole).toBe('function');
  });

  it('should have hasRole function that works', async () => {
    const { hasRole } = await import('../../services/auth.service');
    expect(hasRole('ADMIN', 'ADMIN')).toBe(true);
    expect(hasRole('ADMIN')).toBe(true);
  });
});