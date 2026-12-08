/* NEON STARFALL | js/core/config.js | Runtime configuration (Firebase Realtime Database URL) */

// Firebase Realtime Database URL
// When deployed via GitHub Actions, setting the repository variable or secret
// `FIREBASE_DATABASE_URL` overrides this value during build.
const APP_CONFIG = {
  firebaseDatabaseUrl: 'https://neon-starfall-default-rtdb.firebaseio.com'
};
