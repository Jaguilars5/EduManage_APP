# Expo HAS CHANGED

Read the exact versioned docs at https://docs.expo.dev/versions/v56.0.0/ before writing any code.

## Stack

- Expo SDK **56**, React **19.2.3**, React Native **0.85.3**
- TypeScript strict mode, path alias `@/*` → `src/*`
- **pnpm** (not npm/yarn) — `pnpm-workspace.yaml` overrides `lightningcss` to `1.30.1`
- **NativeWind v5** + **Tailwind CSS v4** (PostCSS), `global.css` imports tailwind + nativewind theme
- **Zustand v5** for state, **Axios** for HTTP, **expo-sqlite** for local DB
- **React Navigation** 7 (native-stack + bottom-tabs), **lucide-react-native** icons

## Structure

```
src/
  app/navigation/   → RootNavigator → Login → SubjectSelect → TeacherTabs (5 tabs: Attendance, Notas, Conducta, Horario, Actividades)
  features/         → auth, attendance, behavior, grading, schedule, activities, session, sync
  shared/           → api/, database/, services/, store/, types/, utils/, hooks/
  constants/        → app-wide tunables (DB_NAME, SYNC_*, DB_RETRY_*, etc.)
```

## Dev commands (Windows — `set` syntax required)

```powershell
pnpm start        # EXPO_EDITOR=cursor && expo start
pnpm android      # + launch Android
pnpm ios          # + launch iOS
pnpm web          # + launch web
```

## Database

- Custom serialized wrapper around expo-sqlite: queued + retry on `SQLITE_BUSY`
- PRAGMAs: `busy_timeout=10000`, `journal_mode=WAL`, `synchronous=NORMAL`
- 9 migrations (v1–v9), version-tracked in `schema_migrations` table
- Offline-first pattern: tables carry `sync_version`, `sync_status`, `device_origin`, `uuid` columns; `sync_queue` table with idempotency keys
- **Web**: SQLite unavailable — `getDb()` throws. Mock DB used during init so web doesn't crash.

## Auth & Session

- Tokens stored in **expo-secure-store**
- Session auto-restored on launch via stored refresh token
- Flow: Login → pick subject → tabbed main screen
- `useSessionStore.loadSession(userId, isConnected)` fetches subjects + periods (online from API, offline from DB)

## Notable plugins

- `babel-preset-expo`, `react-native-worklets/plugin` (babel)
- `expo-build-properties` (android: compileSdk=34, targetSdk=34, minSdk=26)
- `expo-navigation-bar` hidden on Android
- `expo-sqlite`, `expo-secure-store`

## Environment

```env
EXPO_PUBLIC_API_URL=http://<django-backend>:8000
# Android emulator: http://10.0.2.2:8000
# iOS simulator:    http://127.0.0.1:8000
```

`.env` is gitignored. Copy `.env.example` to `.env`.

## Sync

- `SyncManager` runs always (mounted at root); bidirectional sync with Django backend
- `SYNC_BATCH_SIZE=50`, `SYNC_RETRY_INTERVAL_MS=60_000`, `MIN_SYNC_GAP_MS=15_000`
- `PENDING_COUNT_POLL_MS=30_000`
