import { inject, Injectable, signal } from '@angular/core';
import { ApiError, ApiResult, Shipment, TrackingEvent } from '../../core/api/models';
import { TrackingApi } from '../../core/api/tracking-api';
import { Session } from '../../core/state/session';

@Injectable({ providedIn: 'root' })
export class ShipmentStore {
  private readonly api = inject(TrackingApi);
  private readonly session = inject(Session);
  private readonly current = signal<Shipment | null>(null);
  private readonly failure = signal<ApiError | null>(null);
  private readonly busy = signal(false);

  readonly shipment = this.current.asReadonly();
  readonly error = this.failure.asReadonly();
  readonly loading = this.busy.asReadonly();

  async open(): Promise<void> {
    const tenant = this.session.tenant();
    const trackingNumber = this.session.trackingNumber();
    this.busy.set(true);
    const result = await this.api.getShipment(tenant, trackingNumber);
    this.busy.set(false);
    if (tenant !== this.session.tenant() || trackingNumber !== this.session.trackingNumber()) {
      return;
    }
    this.current.set(result.ok ? result.data : null);
    this.failure.set(result.ok ? null : result.error);
  }

  show(trackingNumber: string): Promise<void> {
    this.session.trackingNumber.set(trackingNumber);
    return this.open();
  }

  async register(event: TrackingEvent): Promise<ApiResult<TrackingEvent>> {
    const result = await this.api.registerEvent(
      this.session.tenant(),
      this.session.trackingNumber(),
      event,
    );
    if (result.ok) {
      await this.open();
    }
    return result;
  }

  close(): void {
    this.current.set(null);
    this.failure.set(null);
  }
}
