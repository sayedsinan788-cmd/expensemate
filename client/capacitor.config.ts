/**
 * Capacitor configuration for the ExpenseMate Android shell.
 *
 * The web app is wrapped in a native Android container so a small custom
 * plugin (`ExpenseDetector`) can observe payment notifications. See
 * `docs/AUTOMATIC_EXPENSE_DETECTION.md` for the full native setup.
 *
 * Local `cap` commands (run from `client/`):
 *   npm run android:add      # one-time, requires Android SDK + JDK
 *   npm run android:sync     # build web assets, sync into android/, wire the plugin
 *   npm run cap:open         # open the native project in Android Studio
 *
 * The backend server URL is NOT set here. It is configured at runtime in
 * Settings -> Sync & Backend and stored on the device, so the same APK works
 * against localhost, a LAN IP, or a public server without rebuilding.
 */

const config = {
  appId: 'com.expensemate.app',
  appName: 'ExpenseMate',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
    // The generated app also needs android:usesCleartextTraffic="true" (added by
    // scripts/setup-android.mjs) to reach a LAN server over plain HTTP.
  },
  plugins: {
    // The ExpenseDetector plugin receives sanitized detection events only.
  },
};

export default config;
