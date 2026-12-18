import { JsonPipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { SHIPMENT_STATUSES, ShipmentStatus, TrackingEvent } from '../../core/api/models';
import { Session } from '../../core/state/session';
import { SectionHeading } from '../../shared/section-heading';
import { SHIPMENT_STATUS_INFO } from '../../shared/status-info';
import { ShipmentStore } from '../tracking/shipment-store';
import { EventIdField } from './event-id-field';

interface Outcome {
  status: number;
  label: string;
}

function localNow(): string {
  const now = new Date();
  return new Date(now.getTime() - now.getTimezoneOffset() * 60_000).toISOString().slice(0, 19);
}

@Component({
  selector: 'tn-events-section',
  imports: [EventIdField, FormsModule, JsonPipe, SectionHeading],
  templateUrl: './events-section.html',
  styleUrl: './events-section.css',
})
export class EventsSection {
  private readonly store = inject(ShipmentStore);

  protected readonly session = inject(Session);
  protected readonly statuses = SHIPMENT_STATUSES;
  protected readonly info = SHIPMENT_STATUS_INFO;
  protected readonly status = signal<ShipmentStatus>('CREADA');
  protected readonly customStatus = signal('');
  protected readonly occurredAt = signal(localNow());
  protected readonly note = signal('');
  protected readonly eventId = signal<string>(crypto.randomUUID());
  protected readonly lastEvent = signal<TrackingEvent | null>(null);
  protected readonly outcome = signal<Outcome | null>(null);
  protected readonly sending = signal(false);

  protected readonly draft = computed<TrackingEvent>(() => ({
    eventId: this.eventId().trim(),
    estado: (this.customStatus().trim().toUpperCase() || this.status()) as ShipmentStatus,
    fechaEvento: this.occurredAt() && new Date(this.occurredAt()).toISOString(),
    observacion: this.note().trim() || undefined,
  }));

  protected changeTrackingNumber(value: string): void {
    this.session.trackingNumber.set(value.trim());
    this.store.close();
  }

  protected async send(event: TrackingEvent): Promise<void> {
    this.sending.set(true);
    const result = await this.store.register(event);
    this.sending.set(false);

    if (!result.ok) {
      this.outcome.set({
        status: result.status,
        label: result.status ? result.error.code : 'Sin conexión',
      });
      return;
    }
    this.lastEvent.set(event);
    this.outcome.set({
      status: result.status,
      label: result.status === 201 ? 'Registrado' : 'Duplicado, sin cambios',
    });
    this.eventId.set(crypto.randomUUID());
    this.occurredAt.set(localNow());
    this.note.set('');
  }
}
