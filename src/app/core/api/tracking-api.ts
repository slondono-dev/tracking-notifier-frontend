import {
  ApiResult,
  NotificationTotals,
  NotificationStatus,
  Shipment,
  TrackingEvent,
  WebhookNotification,
} from './models';

export abstract class TrackingApi {
  abstract registerEvent(
    tenant: string,
    trackingNumber: string,
    event: TrackingEvent,
  ): Promise<ApiResult<TrackingEvent>>;
  abstract getShipment(tenant: string, trackingNumber: string): Promise<ApiResult<Shipment>>;
  abstract setWebhook(tenant: string, url: string): Promise<ApiResult<{ url: string }>>;
  abstract getWebhook(tenant: string): Promise<ApiResult<{ url: string }>>;
  abstract listNotifications(
    tenant: string,
    status?: NotificationStatus,
    silent?: boolean,
  ): Promise<ApiResult<WebhookNotification[]>>;
  abstract isHealthy(): Promise<boolean>;
  // Totals of every tenant, read from GET /metrics. Null when the API does not answer.
  abstract getNotificationTotals(): Promise<NotificationTotals | null>;
}
