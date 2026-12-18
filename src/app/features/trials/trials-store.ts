import { inject, Injectable, signal } from '@angular/core';
import { TrackingApi } from '../../core/api/tracking-api';
import { Session } from '../../core/state/session';
import { ShipmentStore } from '../tracking/shipment-store';
import { StepResult, Trial, TrialContext } from './trial';

export interface TrialRun {
  state: 'running' | 'passed' | 'failed';
  steps: readonly StepResult[];
}

@Injectable({ providedIn: 'root' })
export class TrialsStore {
  private readonly api = inject(TrackingApi);
  private readonly session = inject(Session);
  private readonly shipments = inject(ShipmentStore);
  private readonly results = signal<Readonly<Record<string, TrialRun>>>({});
  private readonly busy = signal(false);

  readonly runs = this.results.asReadonly();
  readonly running = this.busy.asReadonly();

  async run(trials: readonly Trial[]): Promise<void> {
    this.busy.set(true);
    try {
      for (const trial of trials) {
        await this.runOne(trial);
      }
    } finally {
      this.busy.set(false);
    }
  }

  private async runOne(trial: Trial): Promise<void> {
    const steps: StepResult[] = [];
    const publish = (state: TrialRun['state']) =>
      this.results.update((runs) => ({ ...runs, [trial.id]: { state, steps: [...steps] } }));
    const context = new TrialContext(
      this.api,
      this.session.tenant(),
      this.session.receiver(),
      (step) => {
        steps.push(step);
        publish('running');
      },
    );

    publish('running');
    await trial.run(context);
    publish(steps.every((step) => step.passed) ? 'passed' : 'failed');

    if (context.hasVisibleShipment && context.tenant === this.session.tenant()) {
      await this.shipments.show(context.trackingNumber);
    }
  }
}
