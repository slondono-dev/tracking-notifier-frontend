import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { exchangeLogInterceptor } from './core/api/exchange-log';
import { HttpTrackingApi } from './core/api/http-tracking-api';
import { TrackingApi } from './core/api/tracking-api';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideHttpClient(withInterceptors([exchangeLogInterceptor])),
    { provide: TrackingApi, useClass: HttpTrackingApi },
  ],
};
