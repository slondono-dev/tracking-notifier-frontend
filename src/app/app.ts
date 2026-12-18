import { Component, DestroyRef, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { TrackingApi } from './core/api/tracking-api';
import { Session } from './core/state/session';
import { Decor } from './features/decor/decor';
import { DocsSection } from './features/docs/docs-section';
import { EventsSection } from './features/events/events-section';
import { RequestLog } from './features/request-log/request-log';
import { TrackingSection } from './features/tracking/tracking-section';
import { TrialsSection } from './features/trials/trials-section';
import { WebhookSection } from './features/webhook/webhook-section';

const HEALTH_INTERVAL_MS = 10_000;

@Component({
  selector: 'tn-root',
  imports: [
    Decor,
    DocsSection,
    EventsSection,
    FormsModule,
    RequestLog,
    TrackingSection,
    TrialsSection,
    WebhookSection,
  ],
  templateUrl: './app.html',
  styleUrl: './app.css',
})
export class App {
  private readonly api = inject(TrackingApi);

  protected readonly session = inject(Session);
  protected readonly healthy = signal<boolean | null>(null);

  constructor() {
    const check = async () => this.healthy.set(await this.api.isHealthy());
    const timer = setInterval(check, HEALTH_INTERVAL_MS);
    inject(DestroyRef).onDestroy(() => clearInterval(timer));
    check();
  }
}
