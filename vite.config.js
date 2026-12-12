import { defineConfig } from 'vite';

// Serve the app from the root path used by the local Docker container and QR link.
export default defineConfig({ base: '/' });
