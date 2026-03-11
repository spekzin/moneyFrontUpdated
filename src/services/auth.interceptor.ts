import { HttpInterceptorFn, HttpErrorResponse } from '@angular/common/http';
import { inject, PLATFORM_ID } from '@angular/core';
import { isPlatformBrowser } from '@angular/common';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const router = inject(Router);
  const platformId = inject(PLATFORM_ID);
  const isBrowser = isPlatformBrowser(platformId);

  // Get token from localStorage (only on browser)
  let token: string | null = null;
  if (isBrowser) {
    token = localStorage.getItem('auth_token');
  }

  // Clone request and add authorization header if token exists
  if (token) {
    req = req.clone({
      setHeaders: {
        Authorization: `Bearer ${token}`,
      },
    });
  }

  return next(req).pipe(
    catchError((error: HttpErrorResponse) => {
      // If 401 Unauthorized, redirect to login (only on browser)
      if (error.status === 401 && isBrowser) {
        localStorage.removeItem('auth_token');
        localStorage.removeItem('auth_usuario');
        router.navigate(['/login']);
      }
      return throwError(() => error);
    }),
  );
};
