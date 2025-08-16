import { CurrentUserData } from '@/modules/auth/decorators/current-user.decorator';

declare global {
  namespace Express {
    interface Request {
      user?: CurrentUserData;
    }
  }
}

export {};
