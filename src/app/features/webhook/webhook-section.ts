import { Component, DestroyRef, effect, inject, signal, untracked } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  ApiError,
  NOTIFICATION_STATUSES,
  NotificationStatus,
  WebhookNotification,
} from '../../core/api/models';
import { TrackingApi } from '../../core/api/tracking-api';
import { Session } from '../../core/state/session';
import { CopyButton } from '../../shared/copy-button';
import { SectionHeading } from '../../shared/section-heading';
import { ShortIdPipe } from '../../shared/short-id';
import { formatDate, NOTIFICATION_STATUS_INFO } from '../../shared/status-info';
import { NotificationsChart } from './notifications-chart';

const REFRESH_INTERVAL_MS = 2_500;

const RECEIVER_PATHS = [
  { path: '/hook', title: 'Todo bien', label: 'Siempre recibe el aviso' },
  { path: '/flaky', title: 'Inestable', label: 'Falla 2 veces y luego lo recibe' },
  { path: '/fail', title: 'Caído', label: 'Nunca lo recibe' },
  { path: '/slow', title: 'Lento', label: 'Tarda tanto que cuenta como fallo' },
] as const;

@Component({
  selector: 'tn-webhook-section',
  imports: [CopyButton, FormsModule, NotificationsChart, SectionHeading, ShortIdPipe],
  templateUrl: './webhook-section.html',
  styleUrl: './webhook-section.css',
})
export class WebhookSection {
  private readonly api = inject(TrackingApi);

  protected readonly session = inject(Session);
  protected readonly receiverPaths = RECEIVER_PATHS;
  protected readonly statuses = NOTIFICATION_STATUSES;
  protected readonly info = NOTIFICATION_STATUS_INFO;
  protected readonly formatDate = formatDate;
  protected readonly url = signal('');
  protected readonly savedUrl = signal<string | null>(null);
  protected readonly filter = signal<NotificationStatus | ''>('');
  protected readonly notifications = signal<readonly WebhookNotification[]>([]);
  protected readonly error = signal<ApiError | null>(null);

  constructor() {
    effect(() => {
      this.session.tenant();
      untracked(() => this.loadWebhook());
    });
    effect(() => {
      this.session.tenant();
      this.filter();
      untracked(() => this.refresh(true));
    });
    const timer = setInterval(() => this.refreshPending(), REFRESH_INTERVAL_MS);
    inject(DestroyRef).onDestroy(() => clearInterval(timer));
  }

  protected async save(): Promise<void> {
    const result = await this.api.setWebhook(this.session.tenant(), this.url().trim());
    this.error.set(result.ok ? null : result.error);
    if (result.ok) {
      this.savedUrl.set(result.data.url);
    }
  }

  protected async refresh(silent = false): Promise<void> {
    const tenant = this.session.tenant();
    const filter = this.filter();
    const result = await this.api.listNotifications(tenant, filter || undefined, silent);
    if (tenant === this.session.tenant() && filter === this.filter()) {
      this.notifications.set(result.ok ? [...result.data].reverse() : []);
    }
  }

  private async loadWebhook(): Promise<void> {
    const tenant = this.session.tenant();
    const result = await this.api.getWebhook(tenant);
    if (tenant !== this.session.tenant()) {
      return;
    }
    const url = result.ok ? result.data.url : null;
    this.savedUrl.set(url);
    this.url.set(url ?? `${this.session.receiver()}/hook`);
    this.error.set(result.ok || result.status === 404 ? null : result.error);
  }

  private refreshPending(): void {
    if (this.notifications().some((notification) => notification.status === 'PENDING')) {
      this.refresh(true);
    }
  }
}
