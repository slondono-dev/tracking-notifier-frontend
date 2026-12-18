import { HttpClient, HttpErrorResponse, HttpResponse } from '@angular/common/http';
import { Component, computed, inject, input, linkedSignal, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { firstValueFrom } from 'rxjs';
import { API_BASE } from '../../core/api/http-tracking-api';
import { Session } from '../../core/state/session';
import { exampleOf, Operation } from './openapi';

interface Reply {
  status: number;
  duration: number;
  body: string;
}

function prettify(text: string | null): string {
  try {
    return JSON.stringify(JSON.parse(text ?? ''), null, 2);
  } catch {
    return text ?? '';
  }
}

@Component({
  selector: 'tn-try-it',
  imports: [FormsModule],
  templateUrl: './try-it.html',
  styleUrl: './try-it.css',
})
export class TryIt {
  readonly operation = input.required<Operation>();

  private readonly http = inject(HttpClient);
  private readonly session = inject(Session);

  protected readonly values = linkedSignal<Record<string, string>>(() =>
    Object.fromEntries(
      this.operation().parameters.map(({ name }) => [name, this.initialValue(name)]),
    ),
  );
  protected readonly body = linkedSignal(() => {
    const schema = this.operation().body;
    return schema ? JSON.stringify(exampleOf(schema), null, 2) : '';
  });
  protected readonly reply = signal<Reply | null>(null);
  protected readonly sending = signal(false);
  protected readonly missingPath = computed(() =>
    this.operation().parameters.some(
      ({ name, in: place }) => place === 'path' && !this.values()[name],
    ),
  );

  protected setValue(name: string, value: string): void {
    this.values.update((values) => ({ ...values, [name]: value }));
  }

  protected async send(): Promise<void> {
    const { method, parameters } = this.operation();
    const filled = (place: string) =>
      Object.fromEntries(
        parameters
          .filter(({ name, in: where }) => where === place && this.values()[name])
          .map(({ name }) => [name, this.values()[name]]),
      );
    const headers: Record<string, string> = filled('header');
    if (this.body()) {
      headers['Content-Type'] = 'application/json';
    }

    this.sending.set(true);
    const startedAt = performance.now();
    const response: HttpResponse<string> | HttpErrorResponse = await firstValueFrom(
      this.http.request(method, API_BASE + this.resolvePath(), {
        headers,
        params: filled('query'),
        body: this.body() || undefined,
        observe: 'response',
        responseType: 'text',
      }),
    ).catch((error: HttpErrorResponse) => error);
    this.sending.set(false);
    this.reply.set({
      status: response.status,
      duration: Math.round(performance.now() - startedAt),
      body: prettify(response instanceof HttpErrorResponse ? response.error : response.body),
    });
  }

  private resolvePath(): string {
    return this.operation().path.replace(/\{(\w+)\}/g, (_, name: string) =>
      encodeURIComponent(this.values()[name]),
    );
  }

  private initialValue(name: string): string {
    if (name === 'X-Tenant-Id') {
      return this.session.tenant();
    }
    return name === 'trackingNumber' ? this.session.trackingNumber() : '';
  }
}
