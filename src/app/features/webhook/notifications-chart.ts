import { Component, computed, DestroyRef, inject, signal } from '@angular/core';
import { NOTIFICATION_STATUSES, NotificationTotals } from '../../core/api/models';
import { TrackingApi } from '../../core/api/tracking-api';
import { NOTIFICATION_STATUS_INFO } from '../../shared/status-info';

const REFRESH_INTERVAL_MS = 3_000;
const RADIUS = 52;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;
const GAP = 4;

interface Slice {
  status: string;
  label: string;
  color: string;
  total: number;
  dash: string;
  offset: number;
}

// Donut with every webhook notification by status, read from GET /metrics
@Component({
  selector: 'tn-notifications-chart',
  template: `
    <div class="heading">
      <h3>Todos los avisos</h3>
      <span class="live" [class.off]="totals() === null">
        {{ totals() === null ? 'Sin datos' : 'En vivo' }}
      </span>
    </div>
    <div class="body">
      <svg viewBox="0 0 128 128" role="img" [attr.aria-label]="summary()">
        <circle class="track" cx="64" cy="64" [attr.r]="radius" />
        @for (slice of slices(); track slice.status) {
          <circle
            class="slice"
            cx="64"
            cy="64"
            [attr.r]="radius"
            [style.stroke]="slice.color"
            [style.stroke-dasharray]="slice.dash"
            [style.stroke-dashoffset]="slice.offset"
          />
        }
        <text class="total" x="64" y="62">{{ total() }}</text>
        <text class="caption" x="64" y="80">avisos</text>
      </svg>
      <ul>
        @for (slice of slices(); track slice.status) {
          <li [style.--status]="slice.color">
            <span class="name">{{ slice.label }}</span>
            <b>{{ slice.total }}</b>
            <span class="share">{{ share(slice.total) }}</span>
          </li>
        }
      </ul>
    </div>
    <p class="hint">De todos los tenants · se actualiza cada 3 segundos</p>
  `,
  styles: `
    :host {
      display: grid;
      gap: 1rem;
      padding: 1.75rem;
    }

    .heading {
      display: flex;
      align-items: center;
      justify-content: space-between;
    }

    h3 {
      font-size: 1.125rem;
      font-weight: 650;
    }

    .live {
      display: flex;
      align-items: center;
      gap: 0.4rem;
      color: var(--muted);
      font-family: var(--mono);
      font-size: 0.7rem;
      letter-spacing: 0.08em;
      text-transform: uppercase;
    }

    .live::before {
      content: '';
      width: 7px;
      height: 7px;
      border-radius: 50%;
      background: var(--success);
      animation: pulse 1.8s ease-out infinite;
    }

    .live.off::before {
      background: #b9bcd2;
      animation: none;
    }

    .body {
      display: grid;
      grid-template-columns: 9.5rem minmax(0, 1fr);
      align-items: center;
      gap: 1.5rem;
    }

    svg {
      width: 100%;
      transform: rotate(-90deg);
      overflow: visible;
    }

    circle {
      fill: none;
      stroke-width: 14;
    }

    .track {
      stroke: var(--lavender);
    }

    .slice {
      stroke-linecap: round;
      transition:
        stroke-dasharray 0.8s cubic-bezier(0.22, 1, 0.36, 1),
        stroke-dashoffset 0.8s cubic-bezier(0.22, 1, 0.36, 1);
    }

    text {
      transform: rotate(90deg);
      transform-origin: 64px 64px;
      text-anchor: middle;
    }

    .total {
      fill: var(--navy);
      font-size: 26px;
      font-weight: 700;
      letter-spacing: -0.04em;
    }

    .caption {
      fill: var(--muted);
      font-family: var(--mono);
      font-size: 9px;
      letter-spacing: 0.12em;
      text-transform: uppercase;
    }

    ul {
      display: grid;
      gap: 0.6rem;
    }

    li {
      display: grid;
      grid-template-columns: minmax(0, 1fr) auto 3rem;
      align-items: baseline;
      gap: 0.75rem;
      font-size: 0.9375rem;
    }

    .name {
      display: flex;
      align-items: center;
      gap: 0.5rem;
      color: var(--ink);
    }

    .name::before {
      content: '';
      width: 10px;
      height: 10px;
      border-radius: 3px;
      background: var(--status);
    }

    b {
      font-family: var(--mono);
      font-weight: 600;
    }

    .share {
      color: var(--muted);
      font-family: var(--mono);
      font-size: 0.8125rem;
      text-align: right;
    }

    @keyframes pulse {
      0% {
        box-shadow: 0 0 0 0 rgb(11 138 95 / 0.45);
      }
      100% {
        box-shadow: 0 0 0 7px rgb(11 138 95 / 0);
      }
    }

    @media (max-width: 600px) {
      :host {
        padding: 1.15rem;
      }

      .body {
        grid-template-columns: 7.5rem minmax(0, 1fr);
        gap: 1rem;
      }
    }
  `,
})
export class NotificationsChart {
  private readonly api = inject(TrackingApi);

  protected readonly radius = RADIUS;
  protected readonly totals = signal<NotificationTotals | null>(null);
  protected readonly total = computed(() => {
    const totals = this.totals();
    return totals ? NOTIFICATION_STATUSES.reduce((sum, status) => sum + totals[status], 0) : 0;
  });

  // Each status is an arc of the same circle, placed after the previous one
  protected readonly slices = computed<Slice[]>(() => {
    const totals = this.totals();
    const total = this.total();
    let start = 0;
    return NOTIFICATION_STATUSES.map((status) => {
      const value = totals?.[status] ?? 0;
      const length = total ? (value / total) * CIRCUMFERENCE : 0;
      const visible = Math.max(length - GAP, value ? 0.01 : 0);
      const slice = {
        status,
        label: NOTIFICATION_STATUS_INFO[status].label,
        color: NOTIFICATION_STATUS_INFO[status].color,
        total: value,
        dash: `${visible} ${CIRCUMFERENCE}`,
        offset: -start,
      };
      start += length;
      return slice;
    });
  });

  protected readonly summary = computed(() =>
    this.slices()
      .map((slice) => `${slice.label}: ${slice.total}`)
      .join(', '),
  );

  constructor() {
    const refresh = async () => {
      if (!document.hidden) {
        this.totals.set(await this.api.getNotificationTotals());
      }
    };
    const timer = setInterval(refresh, REFRESH_INTERVAL_MS);
    inject(DestroyRef).onDestroy(() => clearInterval(timer));
    refresh();
  }

  protected share(value: number): string {
    const total = this.total();
    return total ? `${Math.round((value / total) * 100)}%` : '—';
  }
}
