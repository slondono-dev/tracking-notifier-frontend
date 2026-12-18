# tracking-notifier-frontend

Single-page frontend for the [tracking-notifier](https://github.com/slondono-dev/tracking-notifier) microservice, built with Angular and three.js (WebGL), in Domina's brand colors.

One scrolling page with five sections: tracking lookup, event registration, ten live trials, webhook and notifications, and an API reference generated from `public/openapi.yaml` with a request form for every method. A floating panel lists every request sent. The 3D scene (parcels linked by routes) is background decoration only.

## Run

Start the microservice first (`docker compose up` in its repository, port 3000), then:

```bash
npm install
npm start
```

Open http://localhost:4200. Requests to `/api` are proxied to `http://localhost:3000` (see `proxy.conf.json`), so the backend needs no CORS setup.

```bash
npm test
npm run build
```

`public/openapi.yaml` is a copy of `docs/openapi.yaml` from the backend. Copy it again when the contract changes. In production, serve `dist` behind a server that forwards `/api` to the microservice.

## Structure

```
src/app
  core        API contract, HTTP implementation, request log, session
  shared      status labels, short ids, copy button, section heading
  features
    tracking     lookup and shipment timeline
    events       event form and eventId field
    trials       ten checks against the live API
    webhook      webhook URL and notifications
    docs         OpenAPI parser and reference
    request-log  floating list of requests
    decor        three.js background scene
```

Components depend on the abstract `TrackingApi`, not on HTTP. Each trial is an entry in `trials.ts`, so adding one does not change the code that runs them.
