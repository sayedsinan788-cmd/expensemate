process.env.VERCEL = process.env.VERCEL || '1';
import app, { ensureReady } from './server';

const handler = async (req: any, res: any) => {
  try {
    await ensureReady();
    return app(req, res);
  } catch (err: any) {
    console.error('Vercel serverless invocation error:', err);
    return res.status(500).json({
      error: {
        code: 'INTERNAL_SERVER_ERROR',
        message: err?.message || 'Server error',
      },
    });
  }
};

export = handler;
