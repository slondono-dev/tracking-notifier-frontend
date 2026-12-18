import { parse } from 'yaml';
import { exampleOf, toApiSpec } from './openapi';

const DOCUMENT = `
info: { title: demo, version: 1.0.0, description: Demo }
servers: [{ url: http://localhost:3000 }]
paths:
  /shipments/{trackingNumber}/events:
    post:
      summary: Register
      parameters:
        - $ref: '#/components/parameters/TenantId'
      requestBody:
        content:
          application/json:
            schema: { $ref: '#/components/schemas/Event' }
      responses:
        '201': { description: Created }
components:
  parameters:
    TenantId: { name: X-Tenant-Id, in: header, required: true, schema: { type: string } }
  schemas:
    Status: { type: string, enum: [CREADA, EN_RUTA] }
    Event:
      type: object
      required: [estado]
      properties:
        eventId: { type: string, format: uuid }
        estado: { $ref: '#/components/schemas/Status' }
`;

describe('toApiSpec', () => {
  const [operation] = toApiSpec(parse(DOCUMENT)).operations;

  it('resolves nested references', () => {
    expect(operation.id).toBe('post-shipments-trackingNumber-events');
    expect(operation.parameters[0].name).toBe('X-Tenant-Id');
    expect(operation.body?.properties?.['estado'].enum).toEqual(['CREADA', 'EN_RUTA']);
  });

  it('builds a valid request example', () => {
    expect(exampleOf(operation.body!)).toEqual({
      eventId: expect.stringMatching(/^[0-9a-f-]{36}$/),
      estado: 'CREADA',
    });
  });
});
