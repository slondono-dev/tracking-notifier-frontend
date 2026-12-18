import { Component, input } from '@angular/core';
import { TrackingEvent } from '../../core/api/models';
import { formatDate, SHIPMENT_STATUS_INFO } from '../../shared/status-info';

@Component({
  selector: 'tn-shipment-timeline',
  template: `
    <ol aria-label="Historial de la guía">
      @for (event of events(); track event.eventId) {
        <li [style.--status]="info[event.estado].color" [style.--i]="$index">
          <strong>{{ info[event.estado].label }}</strong>
          <time [attr.datetime]="event.fechaEvento">{{ formatDate(event.fechaEvento) }}</time>
          @if (event.observacion) {
            <p>{{ event.observacion }}</p>
          }
        </li>
      }
    </ol>
  `,
  styles: `
    ol {
      display: grid;
      grid-auto-flow: column;
      grid-auto-columns: minmax(9.5rem, 1fr);
      overflow-x: auto;
      scrollbar-width: thin;
    }

    li {
      position: relative;
      display: grid;
      align-content: start;
      gap: 0.1rem;
      padding: 1.6rem 1rem 0.25rem 0;
      animation: step 0.45s ease-out both;
      animation-delay: calc(var(--i, 0) * 70ms);
    }

    li::before {
      content: '';
      position: absolute;
      top: 0;
      left: 0;
      width: 12px;
      height: 12px;
      border-radius: 50%;
      background: var(--status);
    }

    li::after {
      content: '';
      position: absolute;
      top: 5px;
      left: 18px;
      right: 6px;
      height: 2px;
      background: linear-gradient(90deg, var(--status), #c9cbe0);
    }

    li:last-child::after {
      background: repeating-linear-gradient(90deg, #c9cbe0 0 6px, transparent 6px 12px);
    }

    strong {
      font-weight: 650;
    }

    time,
    p {
      color: var(--muted);
      font-size: 0.8125rem;
    }

    p {
      overflow-wrap: anywhere;
    }

    @keyframes step {
      from {
        opacity: 0;
        transform: translateX(-8px);
      }
    }
  `,
})
export class ShipmentTimeline {
  readonly events = input.required<readonly TrackingEvent[]>();

  protected readonly info = SHIPMENT_STATUS_INFO;
  protected readonly formatDate = formatDate;
}
