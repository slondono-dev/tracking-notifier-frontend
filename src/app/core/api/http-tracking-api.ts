import { HttpClient, HttpContext, HttpErrorResponse } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { SKIP_LOG } from './exchange-log';
import {
  ApiError,
  ApiResult,
  NotificationStatus,
  Shipment,
  TrackingEvent,
  WebhookNotification,
} from './models';
import { TrackingApi } from './tracking-api';

export const API_BASE = '/api';

function toApiError(error: HttpErrorResponse): ApiError {
  return (
    error.error?.error ?? {
      code: 'SIN_CONEXION',
      message: 'El microservicio no responde. Revisa que esté corriendo en el puerto 3000.',
    }
  );
}

@Injectable()
export class HttpTrackingApi extends TrackingApi {
  private readonly http = inject(HttpClient);

  registerEvent(tenant: string, trackingNumber: string, event: TrackingEvent) {
    return this.request<TrackingEvent>('POST', `${this.shipmentPath(trackingNumber)}/events`, {
      tenant,
      body: event,
    });
  }

  getShipment(tenant: string, trackingNumber: string) {
    return this.request<Shipment>('GET', this.shipmentPath(trackingNumber), { tenant });
  }

  setWebhook(tenant: string, url: string) {
    return this.request<{ url: string }>('PUT', '/webhook', { tenant, body: { url } });
  }

  getWebhook(tenant: string) {
    return this.request<{ url: string }>('GET', '/webhook', { tenant });
  }

  async listNotifications(
    tenant: string,
    status?: NotificationStatus,
    silent = false,
  ): Promise<ApiResult<WebhookNotification[]>> {
    const result = await this.request<{ notifications: WebhookNotification[] }>(
      'GET',
      status ? `/notifications?status=${status}` : '/notifications',
      { tenant, silent },
    );
    return result.ok ? { ...result, data: result.data.notifications } : result;
  }

  async isHealthy(): Promise<boolean> {
    const result = await this.request('GET', '/health', { silent: true });
    return result.ok;
  }

  private shipmentPath(trackingNumber: string): string {
    return `/shipments/${encodeURIComponent(trackingNumber)}`;
  }

  private async request<T>(
    method: string,
    path: string,
    options: { tenant?: string; body?: unknown; silent?: boolean },
  ): Promise<ApiResult<T>> {
    try {
      const response = await firstValueFrom(
        this.http.request<T>(method, API_BASE + path, {
          body: options.body,
          headers: options.tenant ? { 'X-Tenant-Id': options.tenant } : {},
          context: new HttpContext().set(SKIP_LOG, options.silent ?? false),
          observe: 'response',
        }),
      );
      return { ok: true, status: response.status, data: response.body as T };
    } catch (error) {
      if (error instanceof HttpErrorResponse) {
        return { ok: false, status: error.status, error: toApiError(error) };
      }
      throw error;
    }
  }
}
