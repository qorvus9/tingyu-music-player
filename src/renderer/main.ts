import { initializePrivateAccount } from '@/services/privateAccount';
if (!import.meta.env.VITE_PRIVATE_MUSIC || (await initializePrivateAccount()))
  await import('./app-main');
