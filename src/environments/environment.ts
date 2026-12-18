// Local development: requests go through the dev-server proxy (proxy.conf.json) to the API on port 3000.
export const environment = {
  apiUrl: '/api',
  publicApiUrl: 'http://localhost:3000',
  // Test webhook receiver, as the API container reaches it inside docker compose
  receiverUrl: 'http://webhook-mock:4000',
};
