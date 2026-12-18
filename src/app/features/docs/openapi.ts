import { environment } from '../../../environments/environment';

export interface Schema {
  type?: string;
  format?: string;
  pattern?: string;
  maxLength?: number;
  enum?: string[];
  example?: unknown;
  required?: string[];
  properties?: Record<string, Schema>;
  items?: Schema;
}

export interface Parameter {
  name: string;
  in: 'path' | 'query' | 'header';
  required?: boolean;
  schema: Schema;
}

export interface ResponseSpec {
  status: string;
  description: string;
  schema?: Schema;
}

export interface Operation {
  id: string;
  method: string;
  path: string;
  summary: string;
  description?: string;
  parameters: Parameter[];
  body?: Schema;
  responses: ResponseSpec[];
}

export interface ApiSpec {
  title: string;
  version: string;
  description: string;
  server: string;
  operations: Operation[];
}

interface RawOperation {
  summary: string;
  description?: string;
  parameters?: Parameter[];
  requestBody?: { content: Record<string, { schema: Schema }> };
  responses: Record<string, { description: string; content?: Record<string, { schema?: Schema }> }>;
}

interface RawSpec {
  info: { title: string; version: string; description: string };
  servers: { url: string }[];
  paths: Record<string, Record<string, RawOperation>>;
}

function dereference(node: unknown, root: unknown): unknown {
  if (Array.isArray(node)) {
    return node.map((item) => dereference(item, root));
  }
  if (node === null || typeof node !== 'object') {
    return node;
  }
  if ('$ref' in node) {
    const target = String(node.$ref)
      .replace('#/', '')
      .split('/')
      .reduce((value, key) => (value as Record<string, unknown>)[key], root);
    return dereference(target, root);
  }
  return Object.fromEntries(
    Object.entries(node).map(([key, value]) => [key, dereference(value, root)]),
  );
}

function contentSchema(content?: Record<string, { schema?: Schema }>): Schema | undefined {
  return content && Object.values(content)[0]?.schema;
}

export function toApiSpec(document: unknown): ApiSpec {
  const raw = dereference(document, document) as RawSpec;
  const operations = Object.entries(raw.paths).flatMap(([path, methods]) =>
    Object.entries(methods).map(([method, operation]) => ({
      id: `${method}${path.replace(/[^A-Za-z]+/g, '-')}`.replace(/-$/, ''),
      method: method.toUpperCase(),
      path,
      summary: operation.summary,
      description: operation.description,
      parameters: operation.parameters ?? [],
      body: contentSchema(operation.requestBody?.content),
      responses: Object.entries(operation.responses).map(([status, response]) => ({
        status,
        description: response.description,
        schema: contentSchema(response.content),
      })),
    })),
  );
  return { ...raw.info, server: raw.servers[0].url, operations };
}

const FORMAT_EXAMPLES: Record<string, () => unknown> = {
  uuid: () => crypto.randomUUID(),
  'date-time': () => new Date().toISOString(),
  uri: () => `${environment.receiverUrl}/hook`,
};

export function exampleOf(schema: Schema): unknown {
  if (schema.example !== undefined) {
    return schema.example;
  }
  if (schema.enum) {
    return schema.enum[0];
  }
  if (schema.properties) {
    return Object.fromEntries(
      Object.entries(schema.properties).map(([name, property]) => [name, exampleOf(property)]),
    );
  }
  if (schema.items) {
    return [exampleOf(schema.items)];
  }
  if (schema.format && FORMAT_EXAMPLES[schema.format]) {
    return FORMAT_EXAMPLES[schema.format]();
  }
  return schema.type === 'integer' ? 1 : schema.type === 'string' ? 'texto' : {};
}
