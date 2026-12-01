import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const blockAdminMiddleware = (req, res, next) => {
  const pathname = (req.url || '').split('?')[0];
  if (pathname === '/admin' || pathname.startsWith('/admin/')) {
    res.statusCode = 406;
    res.end();
    return;
  }
  next();
};

export default defineConfig({
  plugins: [
    react(),
    {
      name: 'block-admin-406',
      configureServer(server) {
        server.middlewares.use(blockAdminMiddleware);
      },
      configurePreviewServer(server) {
        server.middlewares.use(blockAdminMiddleware);
      },
    },
  ],
  server: {
    port: 5173,
  },
});
