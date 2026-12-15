import dotenv from 'dotenv';

dotenv.config();

const required = (name, fallback) => {
  const value = process.env[name] ?? fallback;
  if (value === undefined) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
};

export const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  isProd: (process.env.NODE_ENV || 'development') === 'production',
  port: Number(process.env.PORT || 4000),

  // Comma-separated list of allowed origins for CORS (frontend URLs)
  clientOrigins: (process.env.CLIENT_ORIGIN || 'http://localhost:5173')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean),

  jwtSecret: required('JWT_SECRET'),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '12h',
  cookieName: process.env.COOKIE_NAME || 'vs_admin_token',

  // When the frontend and API live on different sites (e.g. Vercel + Render), the auth
  // cookie must be SameSite=None; Secure. Set COOKIE_CROSS_SITE=true in that deployment.
  crossSiteCookies: String(process.env.COOKIE_CROSS_SITE || '').toLowerCase() === 'true',

  // WhatsApp Business Cloud API settings (all optional — when missing, the service runs in simulate mode)
  whatsapp: {
    mode: process.env.WHATSAPP_MODE || 'auto', // 'auto' | 'live' | 'simulate'
    phoneNumberId: process.env.WHATSAPP_PHONE_NUMBER_ID || '',
    accessToken: process.env.WHATSAPP_ACCESS_TOKEN || '',
    graphVersion: process.env.WHATSAPP_GRAPH_VERSION || 'v21.0',
    defaultCountryCode: process.env.WHATSAPP_DEFAULT_COUNTRY_CODE || '91',
    // Meta template names (must be approved in WhatsApp Manager). If a template is not
    // configured we fall back to sending a plain text message when the 24h session allows it.
    templates: {
      NEW_BOOKING: process.env.WHATSAPP_TEMPLATE_NEW_BOOKING || '',
      BOOKING_CONFIRMED: process.env.WHATSAPP_TEMPLATE_CONFIRMED || '',
      BOOKING_CANCELLED: process.env.WHATSAPP_TEMPLATE_CANCELLED || '',
      BOOKING_RESCHEDULED: process.env.WHATSAPP_TEMPLATE_RESCHEDULED || '',
      BOOKING_REJECTED: process.env.WHATSAPP_TEMPLATE_CANCELLED || '',
      BOOKING_COMPLETED: process.env.WHATSAPP_TEMPLATE_CONFIRMED || '',
      BOOKING_NO_SHOW: process.env.WHATSAPP_TEMPLATE_CANCELLED || '',
    },
  },

  uploadDir: process.env.UPLOAD_DIR || 'uploads',
  maxUploadMb: Number(process.env.MAX_UPLOAD_MB || 5),
};
