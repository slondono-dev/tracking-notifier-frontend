export const SHIPMENT_STATUSES = ['CREADA', 'EN_RUTA', 'ENTREGADA', 'DEVUELTA'] as const;
export type ShipmentStatus = (typeof SHIPMENT_STATUSES)[number];

export const NOTIFICATION_STATUSES = ['PENDING', 'DELIVERED', 'FAILED'] as const;
export type NotificationStatus = (typeof NOTIFICATION_STATUSES)[number];

export type NotificationTotals = Record<NotificationStatus, number>;

export interface TrackingEvent {
  eventId: string;
  estado: ShipmentStatus;
  fechaEvento: string;
  observacion?: string;
}

export interface Shipment {
  trackingNumber: string;
  currentStatus: ShipmentStatus;
  events: TrackingEvent[];
}

export interface WebhookNotification {
  id: number;
  eventId: string;
  status: NotificationStatus;
  attempts: number;
  nextAttemptAt: string;
  lastError?: string;
}

export interface ApiError {
  code: string;
  message: string;
  details?: unknown;
}

export type ApiResult<T> =
  { ok: true; status: number; data: T } | { ok: false; status: number; error: ApiError };

export function isFinal(status: ShipmentStatus): boolean {
  return status === 'ENTREGADA' || status === 'DEVUELTA';
}
