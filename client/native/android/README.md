# Native Android integration

This folder holds the native Android sources for Automatic Expense Detection.
They are **templates to copy into a generated Capacitor Android project** — see
`docs/AUTOMATIC_EXPENSE_DETECTION.md` for the full walkthrough.

```
android/
  AndroidManifest.snippet.xml                 # merge into the app manifest
  app/src/main/java/com/expensemate/app/
    DetectionParser.kt                        # on-device notification parser
    DetectionStore.kt                         # durable sanitized queue
    DetectionEvents.kt                        # service -> plugin event bus
    ExpenseDetectorService.kt                 # NotificationListenerService
    ExpenseDetectorPlugin.kt                  # Capacitor plugin bridge
```

## Wiring into the generated project

```bash
# from client/
npm install
npm run build
npx cap add android
npm run cap:sync
```

1. Copy `app/src/main/java/com/expensemate/app/*.kt` into the generated
   `client/android/app/src/main/java/com/expensemate/app/`.
2. Merge `AndroidManifest.snippet.xml` into
   `client/android/app/src/main/AndroidManifest.xml`.
3. Build: `cd client/android && ./gradlew assembleDebug`.

Requires JDK 17+, the Android SDK, and Gradle. It cannot be built in an
environment without the Android SDK.
