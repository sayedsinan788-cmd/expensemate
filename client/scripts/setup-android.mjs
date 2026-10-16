#!/usr/bin/env node
/**
 * Idempotent wiring of the native ExpenseDetector plugin into a generated
 * Capacitor Android project.
 *
 * Run AFTER `npx cap add android` (one-time) and after every `cap sync`.
 *
 *   node scripts/setup-android.mjs
 *
 * It does three things, each safe to repeat:
 *   1. Copies the Kotlin sources from native/android/... into the generated
 *      android/ project.
 *   2. Ensures the NotificationListenerService is declared in AndroidManifest.
 *   3. Ensures MainActivity registers the ExpenseDetector plugin.
 *
 * If the Android project does not exist yet it prints the setup steps and exits
 * without changes (this is expected in environments without the Android SDK).
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const clientDir = path.resolve(__dirname, '..');
const androidDir = path.join(clientDir, 'android');
const appJavaDir = path.join(androidDir, 'app', 'src', 'main', 'java', 'com', 'expensemate', 'app');
const manifestPath = path.join(androidDir, 'app', 'src', 'main', 'AndroidManifest.xml');
const nativeSrcDir = path.join(clientDir, 'native', 'android', 'app', 'src', 'main', 'java', 'com', 'expensemate', 'app');

function log(msg) {
  console.log(`[setup-android] ${msg}`);
}

if (!fs.existsSync(androidDir)) {
  log('No ./android project found. Create it first:');
  log('  cd client');
  log('  npm install');
  log('  npm run build');
  log('  npx cap add android');
  log('  npx cap sync android');
  log('  node scripts/setup-android.mjs');
  process.exit(0);
}

// 1. Copy Kotlin sources.
fs.mkdirSync(appJavaDir, { recursive: true });
const kotlinFiles = fs.readdirSync(nativeSrcDir).filter((f) => f.endsWith('.kt'));
for (const file of kotlinFiles) {
  fs.copyFileSync(path.join(nativeSrcDir, file), path.join(appJavaDir, file));
}
log(`Copied ${kotlinFiles.length} Kotlin source file(s).`);

// 2. Manifest: ensure the notification listener service is declared.
if (fs.existsSync(manifestPath)) {
  let manifest = fs.readFileSync(manifestPath, 'utf8');
  if (!manifest.includes('ExpenseDetectorService')) {
    const serviceBlock = `
        <!-- Automatic Expense Detection: reads payment notifications on-device. -->
        <service
            android:name=".ExpenseDetectorService"
            android:label="ExpenseMate Detection"
            android:exported="true"
            android:permission="android.permission.BIND_NOTIFICATION_LISTENER_SERVICE">
            <intent-filter>
                <action android:name="android.service.notification.NotificationListenerService" />
            </intent-filter>
        </service>
`;
    manifest = manifest.replace('</application>', `${serviceBlock}    </application>`);
    fs.writeFileSync(manifestPath, manifest);
    log('Declared ExpenseDetectorService in AndroidManifest.xml.');
  } else {
    log('AndroidManifest.xml already declares ExpenseDetectorService.');
  }

  // Allow talking to a LAN/self-hosted server over plain HTTP. Without this,
  // Android 9+ blocks cleartext requests to e.g. http://192.168.1.10:4000.
  if (!manifest.includes('usesCleartextTraffic')) {
    manifest = manifest.replace(/<application\b/, '<application android:usesCleartextTraffic="true"');
    fs.writeFileSync(manifestPath, manifest);
    log('Enabled android:usesCleartextTraffic for LAN/self-hosted servers.');
  }
} else {
  log(`WARNING: manifest not found at ${manifestPath}`);
}

// 3. MainActivity: register the plugin.
const javaMain = path.join(appJavaDir, 'MainActivity.java');
const ktMain = path.join(appJavaDir, 'MainActivity.kt');

if (fs.existsSync(javaMain)) {
  let src = fs.readFileSync(javaMain, 'utf8');
  if (!src.includes('registerPlugin(ExpenseDetectorPlugin')) {
    if (!src.includes('import android.os.Bundle;')) {
      src = src.replace('package com.expensemate.app;', 'package com.expensemate.app;\n\nimport android.os.Bundle;');
    }
    if (src.includes('class MainActivity extends BridgeActivity {}')) {
      src = src.replace(
        'class MainActivity extends BridgeActivity {}',
        `class MainActivity extends BridgeActivity {
    @Override
    public void onCreate(Bundle savedInstanceState) {
        registerPlugin(ExpenseDetectorPlugin.class);
        super.onCreate(savedInstanceState);
    }
}`
      );
    } else {
      // Non-default MainActivity — inject registerPlugin into onCreate if found.
      src = src.replace(
        /(super\.onCreate\(savedInstanceState\);)/,
        'registerPlugin(ExpenseDetectorPlugin.class);\n        $1'
      );
    }
    fs.writeFileSync(javaMain, src);
    log('Registered ExpenseDetector plugin in MainActivity.java.');
  } else {
    log('MainActivity.java already registers the ExpenseDetector plugin.');
  }
} else if (fs.existsSync(ktMain)) {
  let src = fs.readFileSync(ktMain, 'utf8');
  if (!src.includes('registerPlugin(ExpenseDetectorPlugin')) {
    src = src.replace(
      /(super\.onCreate\(savedInstanceState\))/,
      'registerPlugin(ExpenseDetectorPlugin::class.java)\n        $1'
    );
    fs.writeFileSync(ktMain, src);
    log('Registered ExpenseDetector plugin in MainActivity.kt.');
  } else {
    log('MainActivity.kt already registers the ExpenseDetector plugin.');
  }
} else {
  log('WARNING: MainActivity not found — register ExpenseDetectorPlugin manually.');
}

log('Done. Next: cd client/android && ./gradlew assembleDebug');
