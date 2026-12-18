import {
  ApiResult,
  isFinal,
  Shipment,
  TrackingEvent,
  WebhookNotification,
} from '../../core/api/models';
import { TrackingApi } from '../../core/api/tracking-api';
import { StepResult, TrialContext } from './trial';
import { TRIALS } from './trials';

function success<T>(status: number, data: T): ApiResult<T> {
  return { ok: true, status, data };
}

function failure(status: number, code: string): ApiResult<never> {
  return { ok: false, status, error: { code, message: code } };
}

class InMemoryTrackingApi extends TrackingApi {
  private readonly shipments = new Map<string, Shipment>();
  private webhook = '';
  private enqueued = false;

  async registerEvent(tenant: string, trackingNumber: string, event: TrackingEvent) {
    if (!tenant) return failure(400, 'INVALID_TENANT');
    if (event.estado === ('PERDIDA' as string)) return failure(400, 'VALIDATION_ERROR');
    const key = `${tenant}/${trackingNumber}`;
    const shipment = this.shipments.get(key) ?? {
      trackingNumber,
      currentStatus: event.estado,
      events: [],
    };
    const existing = shipment.events.find(({ eventId }) => eventId === event.eventId);
    if (existing) {
      return existing.estado === event.estado
        ? success(200, existing)
        : failure(409, 'EVENT_CONFLICT');
    }
    const latest =
      shipment.events
        .map(({ fechaEvento }) => fechaEvento)
        .sort()
        .at(-1) ?? '';
    const goesBack = event.estado === 'CREADA' && shipment.currentStatus === 'EN_RUTA';
    if (isFinal(shipment.currentStatus) && shipment.events.length) {
      return failure(409, 'INVALID_TRANSITION');
    }
    if (event.fechaEvento >= latest) {
      if (goesBack) return failure(409, 'INVALID_TRANSITION');
      shipment.currentStatus = event.estado;
    }
    shipment.events.push(event);
    this.shipments.set(key, shipment);
    this.enqueued = true;
    return success(201, event);
  }

  async getShipment(tenant: string, trackingNumber: string) {
    const shipment = this.shipments.get(`${tenant}/${trackingNumber}`);
    return shipment ? success(200, shipment) : failure(404, 'SHIPMENT_NOT_FOUND');
  }

  async setWebhook(_tenant: string, url: string) {
    this.webhook = url;
    return success(200, { url });
  }

  async getWebhook() {
    return success(200, { url: this.webhook });
  }

  async listNotifications(): Promise<ApiResult<WebhookNotification[]>> {
    const down = this.webhook.endsWith('/fail');
    const notification: WebhookNotification = {
      id: 1,
      eventId: '',
      status: down ? 'FAILED' : 'DELIVERED',
      attempts: down ? 5 : 3,
      nextAttemptAt: '',
    };
    return success(200, this.enqueued ? [notification] : []);
  }

  async getNotificationTotals() {
    return null;
  }

  async isHealthy() {
    return true;
  }
}

async function runTrial(id: string, api: TrackingApi): Promise<StepResult[]> {
  const steps: StepResult[] = [];
  const trial = TRIALS.find((candidate) => candidate.id === id)!;
  await trial.run(
    new TrialContext(api, 'acme', 'http://receiver', (step) => void steps.push(step)),
  );
  return steps;
}

describe('trials', () => {
  it.each(TRIALS.map(({ id }) => id))('%s passes against a correct service', async (id) => {
    const steps = await runTrial(id, new InMemoryTrackingApi());
    expect(steps.length).toBeGreaterThan(1);
    expect(steps.filter((step) => !step.passed)).toEqual([]);
  });

  it('reports a failed step when the service accepts a conflicting event', async () => {
    class PermissiveApi extends InMemoryTrackingApi {
      override async registerEvent(_tenant: string, _trackingNumber: string, event: TrackingEvent) {
        return success(201, event);
      }
    }
    const steps = await runTrial('conflict', new PermissiveApi());
    expect(steps.at(-1)).toMatchObject({
      passed: false,
      expected: '409 EVENT_CONFLICT',
      actual: '201',
    });
  });
});
