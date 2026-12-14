import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { UserRole } from '@cupoflow/shared';
import { RolesGuard } from './roles.guard';

function createMockContext(userRole?: UserRole): ExecutionContext {
  const request = userRole
    ? {
        user: {
          userId: 'u-1',
          tenantId: 't-1',
          email: 'a@b.com',
          role: userRole,
          specialistId: null,
        },
      }
    : {};

  return {
    getHandler: () => ({}),
    getClass: () => ({}),
    switchToHttp: () => ({
      getRequest: () => request,
    }),
  } as unknown as ExecutionContext;
}

describe('RolesGuard', () => {
  it('allows access when no roles metadata is defined', () => {
    const reflector = { getAllAndOverride: jest.fn().mockReturnValue(undefined) } as unknown as Reflector;
    const guard = new RolesGuard(reflector);

    expect(guard.canActivate(createMockContext('RECEPTIONIST'))).toBe(true);
  });

  it('allows access when user has one of the required roles', () => {
    const reflector = {
      getAllAndOverride: jest.fn().mockReturnValue(['OWNER', 'ADMIN']),
    } as unknown as Reflector;
    const guard = new RolesGuard(reflector);

    expect(guard.canActivate(createMockContext('ADMIN'))).toBe(true);
  });

  it('throws ForbiddenException when user role is insufficient', () => {
    const reflector = {
      getAllAndOverride: jest.fn().mockReturnValue(['OWNER']),
    } as unknown as Reflector;
    const guard = new RolesGuard(reflector);

    expect(() => guard.canActivate(createMockContext('RECEPTIONIST'))).toThrow(ForbiddenException);
  });
});
