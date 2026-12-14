import type { UserRole } from '@cupoflow/shared';
import type { Request } from 'express';

export interface AuthenticatedUser {
  userId: string;
  tenantId: string;
  email: string;
  role: UserRole;
  specialistId: string | null;
}

export interface RequestWithUser extends Request {
  user?: AuthenticatedUser;
}
