import { Component, computed, effect, inject, untracked } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Session } from '../../core/state/session';
import { CopyButton } from '../../shared/copy-button';
import { SHIPMENT_STATUS_INFO } from '../../shared/status-info';
import { ShipmentStore } from './shipment-store';
import { ShipmentTimeline } from './shipment-timeline';

@Component({
  selector: 'tn-tracking-section',
  imports: [CopyButton, FormsModule, ShipmentTimeline],
  templateUrl: './tracking-section.html',
  styleUrl: './tracking-section.css',
})
export class TrackingSection {
  protected readonly session = inject(Session);
  protected readonly store = inject(ShipmentStore);
  protected readonly status = computed(() => {
    const status = this.store.shipment()?.currentStatus;
    return status && SHIPMENT_STATUS_INFO[status];
  });

  constructor() {
    effect(() => {
      this.session.tenant();
      untracked(() => this.store.close());
    });
  }

  protected changeTrackingNumber(value: string): void {
    this.session.trackingNumber.set(value.trim());
    this.store.close();
  }
}
