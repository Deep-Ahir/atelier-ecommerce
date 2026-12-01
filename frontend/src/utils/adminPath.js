const rawAdminPath = String(import.meta.env.VITE_ADMIN_PATH || '').trim();

const normalizedPath = rawAdminPath
  ? `/${rawAdminPath.replace(/^\/+|\/+$/g, '')}`
  : '/atelier-studio-89x';

// Never allow /admin as the resolved admin console path
export const ADMIN_PATH =
  normalizedPath.toLowerCase() === '/admin'
    ? '/atelier-studio-89x'
    : normalizedPath;
