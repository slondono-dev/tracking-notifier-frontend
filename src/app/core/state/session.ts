import { effect, Injectable, signal } from '@angular/core';
import { environment } from '../../../environments/environment';

const STORAGE_KEY = 'tracking-notifier.session.v3';

interface SessionData {
  tenant: string;
  trackingNumber: string;
  receiver: string;
}

const DEFAULTS: SessionData = {
  tenant: 'pruebas',
  trackingNumber: 'GUIA1',
  receiver: environment.receiverUrl,
};

function restore(): SessionData {
  try {
    return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}') };
  } catch {
    return DEFAULTS;
  }
}

@Injectable({ providedIn: 'root' })
export class Session {
  private readonly initial = restore();

  readonly tenant = signal(this.initial.tenant);
  readonly trackingNumber = signal(this.initial.trackingNumber);
  readonly receiver = signal(this.initial.receiver);

  constructor() {
    effect(() => {
      const data: SessionData = {
        tenant: this.tenant(),
        trackingNumber: this.trackingNumber(),
        receiver: this.receiver(),
      };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    });
  }
}
