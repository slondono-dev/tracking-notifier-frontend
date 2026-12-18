// Production build (ng build). The page calls /api and vercel.json forwards it to the API,
// so no CORS is needed. If the API URL changes, update it here and in vercel.json.
// receiverUrl is the public test webhook receiver.
export const environment = {
  apiUrl: '/api',
  publicApiUrl: 'https://tracking-notifier-api.onrender.com',
  receiverUrl: 'https://tracking-notifier-mock.onrender.com',
};
