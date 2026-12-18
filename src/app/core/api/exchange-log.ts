import {
  HttpContextToken,
  HttpErrorResponse,
  HttpInterceptorFn,
  HttpResponse,
} from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import { tap } from 'rxjs';

export interface Exchange {
  id: number;
  method: string;
  path: string;
  tenant: string | null;
  status: number;
  duration: number;
  request: unknown;
  response: unknown;
}

const MAX_EXCHANGES = 25;

export const SKIP_LOG = new HttpContextToken(() => false);

@Injectable({ providedIn: 'root' })
export class ExchangeLog {
  private readonly entries = signal<readonly Exchange[]>([]);
  private nextId = 1;

  readonly exchanges = this.entries.asReadonly();
  readonly latest = computed(() => this.entries()[0]);

  add(exchange: Omit<Exchange, 'id'>): void {
    const entry = { ...exchange, id: this.nextId++ };
    this.entries.update((entries) => [entry, ...entries].slice(0, MAX_EXCHANGES));
  }
}

export const exchangeLogInterceptor: HttpInterceptorFn = (request, next) => {
  if (request.context.get(SKIP_LOG)) {
    return next(request);
  }
  const log = inject(ExchangeLog);
  const startedAt = performance.now();
  const record = (status: number, response: unknown) =>
    log.add({
      method: request.method,
      path: request.urlWithParams.replace(/^\/api/, ''),
      tenant: request.headers.get('X-Tenant-Id'),
      status,
      duration: Math.round(performance.now() - startedAt),
      request: request.body,
      response,
    });

  return next(request).pipe(
    tap({
      next: (event) => {
        if (event instanceof HttpResponse) {
          record(event.status, event.body);
        }
      },
      error: (error: HttpErrorResponse) => record(error.status, error.error),
    }),
  );
};
