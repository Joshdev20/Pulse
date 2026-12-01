/**
 * API origin for every request.
 *
 * `EXPO_PUBLIC_*` variables are inlined at build time, so the property access
 * below has to stay literal for Expo to substitute it. The fallback is the
 * production API, so a build without an .env still reaches a real server.
 */
const configured = process.env.EXPO_PUBLIC_API_URL?.trim() ?? ''

export const API_BASE = (configured || 'https://pulse-api-y16m.onrender.com').replace(/\/+$/, '')
