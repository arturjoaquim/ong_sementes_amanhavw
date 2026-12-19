import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { map } from 'rxjs/operators';
import { AuthService } from '../services/auth.service';

export function roleGuard(...requiredRoles: string[]): CanActivateFn {
  return () => {
    const authService = inject(AuthService);
    const router = inject(Router);

    const evaluate = () => {
      if (authService.hasAnyRole(...requiredRoles)) {
        return true;
      }
      const fallback = authService.getDefaultRoute();
      return router.createUrlTree([fallback]);
    };

    if (authService.getUser()) {
      return evaluate();
    }

    return authService.checkSession().pipe(
      map((user) => {
        if (!user) {
          return router.createUrlTree(['/login']);
        }
        return evaluate();
      }),
    );
  };
}
