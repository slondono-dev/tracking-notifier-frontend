import { NotificationStatus, ShipmentStatus } from '../core/api/models';

export const SHIPMENT_STATUS_INFO: Record<ShipmentStatus, { label: string; color: string }> = {
  CREADA: { label: 'Creada', color: '#1722ff' },
  EN_RUTA: { label: 'En ruta', color: '#c98a00' },
  ENTREGADA: { label: 'Entregada', color: '#0b8a5f' },
  DEVUELTA: { label: 'Devuelta', color: '#c8102e' },
};

export const NOTIFICATION_STATUS_INFO: Record<
  NotificationStatus,
  { label: string; color: string }
> = {
  PENDING: { label: 'Pendiente', color: '#c98a00' },
  DELIVERED: { label: 'Entregada', color: '#0b8a5f' },
  FAILED: { label: 'Fallida', color: '#c8102e' },
};

const DATE_FORMAT = new Intl.DateTimeFormat('es-CO', {
  day: 'numeric',
  month: 'short',
  hour: '2-digit',
  minute: '2-digit',
  hour12: false,
});

export function formatDate(value: string): string {
  return DATE_FORMAT.format(new Date(value));
}
