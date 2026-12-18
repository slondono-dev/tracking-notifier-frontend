import {
  ApiResult,
  NotificationStatus,
  ShipmentStatus,
  TrackingEvent,
} from '../../core/api/models';
import { TrackingApi } from '../../core/api/tracking-api';

export interface StepResult {
  label: string;
  expected: string;
  actual: string;
  passed: boolean;
}

export interface Trial {
  id: string;
  title: string;
  summary: string;
  run(context: TrialContext): Promise<void>;
}

const POLL_INTERVAL_MS = 700;

export class TrialContext {
  readonly trackingNumber = `ENSAYO-${crypto.randomUUID().slice(0, 6).toUpperCase()}`;
  readonly isolatedTenant = `ensayo-${crypto.randomUUID().slice(0, 8)}`;
  hasVisibleShipment = false;

  constructor(
    readonly api: TrackingApi,
    readonly tenant: string,
    readonly receiver: string,
    private readonly report: (step: StepResult) => Promise<void> | void,
  ) {}

  event(estado: ShipmentStatus, minutesAgo: number, observacion?: string): TrackingEvent {
    return {
      eventId: crypto.randomUUID(),
      estado,
      fechaEvento: new Date(Date.now() - minutesAgo * 60_000).toISOString(),
      observacion,
    };
  }

  async send(event: TrackingEvent, tenant = this.tenant): Promise<ApiResult<TrackingEvent>> {
    const result = await this.api.registerEvent(tenant, this.trackingNumber, event);
    this.hasVisibleShipment ||= result.ok && tenant === this.tenant;
    return result;
  }

  async expectStatus(
    label: string,
    expected: number,
    request: Promise<ApiResult<unknown>>,
    code?: string,
  ): Promise<void> {
    const result = await request;
    const actualCode = result.ok ? undefined : result.error.code;
    await this.report({
      label,
      expected: [expected, code].filter(Boolean).join(' '),
      actual: [result.status || 'Sin respuesta', actualCode].filter(Boolean).join(' '),
      passed: result.status === expected && (!code || code === actualCode),
    });
  }

  async expectCurrentStatus(label: string, expected: ShipmentStatus): Promise<void> {
    const result = await this.api.getShipment(this.tenant, this.trackingNumber);
    const actual = result.ok ? result.data.currentStatus : result.error.code;
    await this.report({ label, expected, actual, passed: actual === expected });
  }

  async expectNotification(
    label: string,
    status: NotificationStatus,
    attempts: number,
    timeoutMs: number,
  ): Promise<void> {
    const expected = `${status}, ${attempts} intentos`;
    const deadline = Date.now() + timeoutMs;
    let actual = 'Sin notificación';
    while (Date.now() < deadline) {
      const result = await this.api.listNotifications(this.isolatedTenant);
      const notification = result.ok ? result.data[0] : undefined;
      if (!result.ok) {
        actual = result.error.code;
        break;
      }
      if (notification) {
        actual = `${notification.status}, ${notification.attempts} intentos`;
        if (notification.status !== 'PENDING') {
          break;
        }
      }
      await new Promise((resolve) => setTimeout(resolve, POLL_INTERVAL_MS));
    }
    await this.report({ label, expected, actual, passed: actual === expected });
  }
}
