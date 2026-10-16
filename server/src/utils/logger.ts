export const logger = {
  info: (message: string, meta?: any) => {
    console.log(`[INFO] ${new Date().toISOString()} - ${message}`, meta ? JSON.stringify(meta) : '');
  },
  warn: (message: string, meta?: any) => {
    console.warn(`[WARN] ${new Date().toISOString()} - ${message}`, meta ? JSON.stringify(meta) : '');
  },
  error: (message: string, err?: any) => {
    // Sanitize any potential sensitive fields
    const safeError = err instanceof Error ? { message: err.message, name: err.name } : err;
    console.error(`[ERROR] ${new Date().toISOString()} - ${message}`, safeError || '');
  },
};
