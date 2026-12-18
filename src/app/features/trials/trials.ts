import { ShipmentStatus } from '../../core/api/models';
import { Trial } from './trial';

export const TRIALS: readonly Trial[] = [
  {
    id: 'full-route',
    title: 'Recorrido completo',
    summary: 'La guía se crea, sale a ruta y se entrega.',
    async run(t) {
      await t.expectStatus('Creada', 201, t.send(t.event('CREADA', 180, 'Recogida en bodega')));
      await t.expectStatus('En ruta', 201, t.send(t.event('EN_RUTA', 90, 'Sale a reparto')));
      await t.expectStatus('Entregada', 201, t.send(t.event('ENTREGADA', 5, 'Recibe portería')));
      await t.expectCurrentStatus('Estado final de la guía', 'ENTREGADA');
    },
  },
  {
    id: 'duplicate',
    title: 'Evento duplicado',
    summary: 'El mismo evento enviado dos veces se guarda una sola vez.',
    async run(t) {
      const event = t.event('CREADA', 30);
      await t.expectStatus('Primer envío', 201, t.send(event));
      await t.expectStatus('Mismo evento otra vez', 200, t.send(event));
    },
  },
  {
    id: 'conflict',
    title: 'eventId con otros datos',
    summary: 'Un eventId ya usado no puede traer un estado distinto.',
    async run(t) {
      const event = t.event('CREADA', 30);
      await t.expectStatus('Primer envío', 201, t.send(event));
      await t.expectStatus(
        'Mismo eventId, otro estado',
        409,
        t.send({ ...event, estado: 'EN_RUTA' }),
        'EVENT_CONFLICT',
      );
    },
  },
  {
    id: 'final-status',
    title: 'Guía ya devuelta',
    summary: 'Una guía en estado final no acepta más eventos.',
    async run(t) {
      await t.expectStatus('Creada', 201, t.send(t.event('CREADA', 60)));
      await t.expectStatus('Devuelta', 201, t.send(t.event('DEVUELTA', 30, 'Dirección errada')));
      await t.expectStatus(
        'Intento de volver a ruta',
        409,
        t.send(t.event('EN_RUTA', 5)),
        'INVALID_TRANSITION',
      );
    },
  },
  {
    id: 'backwards',
    title: 'Regreso a Creada',
    summary: 'Una guía en ruta no puede volver al inicio.',
    async run(t) {
      await t.expectStatus('En ruta', 201, t.send(t.event('EN_RUTA', 60)));
      await t.expectStatus(
        'Intento de volver a Creada',
        409,
        t.send(t.event('CREADA', 5)),
        'INVALID_TRANSITION',
      );
    },
  },
  {
    id: 'late-event',
    title: 'Evento atrasado',
    summary: 'Llega tarde: entra al historial sin cambiar el estado actual.',
    async run(t) {
      await t.expectStatus('En ruta', 201, t.send(t.event('EN_RUTA', 20)));
      await t.expectStatus('Creada, con fecha anterior', 201, t.send(t.event('CREADA', 120)));
      await t.expectCurrentStatus('El estado no retrocede', 'EN_RUTA');
    },
  },
  {
    id: 'tenant-isolation',
    title: 'Aislamiento entre tenants',
    summary: 'Otro tenant no puede ver la guía.',
    async run(t) {
      await t.expectStatus('Creada', 201, t.send(t.event('CREADA', 15)));
      await t.expectStatus(
        'Consulta desde otro tenant',
        404,
        t.api.getShipment(t.isolatedTenant, t.trackingNumber),
        'SHIPMENT_NOT_FOUND',
      );
    },
  },
  {
    id: 'invalid-input',
    title: 'Datos inválidos',
    summary: 'Sin tenant o con un estado que no existe, la API rechaza el envío.',
    async run(t) {
      const event = t.event('CREADA', 10);
      await t.expectStatus('Sin X-Tenant-Id', 400, t.send(event, ''), 'INVALID_TENANT');
      await t.expectStatus(
        'Estado desconocido',
        400,
        t.send({ ...event, estado: 'PERDIDA' as ShipmentStatus }),
        'VALIDATION_ERROR',
      );
    },
  },
  {
    id: 'webhook-retry',
    title: 'Webhook inestable',
    summary: 'El receptor falla dos veces y recibe el aviso al tercer intento.',
    async run(t) {
      const url = `${t.receiver}/flaky`;
      await t.expectStatus('Webhook en /flaky', 200, t.api.setWebhook(t.isolatedTenant, url));
      await t.expectStatus('Evento', 201, t.send(t.event('CREADA', 1), t.isolatedTenant));
      await t.expectNotification('Notificación', 'DELIVERED', 3, 25_000);
    },
  },
  {
    id: 'webhook-down',
    title: 'Webhook caído',
    summary: 'El receptor siempre falla. Se agotan los cinco intentos en unos 20 segundos.',
    async run(t) {
      const url = `${t.receiver}/fail`;
      await t.expectStatus('Webhook en /fail', 200, t.api.setWebhook(t.isolatedTenant, url));
      await t.expectStatus('Evento', 201, t.send(t.event('CREADA', 1), t.isolatedTenant));
      await t.expectNotification('Notificación', 'FAILED', 5, 50_000);
    },
  },
];
