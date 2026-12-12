import { SetMetadata } from '@nestjs/common';
import type { UserRole } from '@cupoflow/shared';

export const ROLES_METADATA_KEY = 'cupoflow:roles';

export const Roles = (...roles: UserRole[]) => SetMetadata(ROLES_METADATA_KEY, roles);
