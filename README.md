# EduManage — Aplicación Móvil Docente (`EduManage_APP`)

Aplicación móvil **offline-first** para docentes de la plataforma **EduManage** (`Docente App`), desarrollada con **Expo SDK 56**, **React Native 0.85**, **TypeScript** y **NativeWind v5**. Permite registrar asistencia, calificaciones, conducta y consultar horarios y actividades incluso sin conexión a internet, sincronizando automáticamente con `EduManage_BACK` al recuperar conectividad.

---

## Stack tecnológico

| Categoría | Tecnologías |
| :--- | :--- |
| **Framework móvil** | Expo SDK 56, React 19, React Native 0.85, TypeScript (strict mode) |
| **Estilos e iconos** | NativeWind v5, Tailwind CSS v4 (PostCSS), `lucide-react-native` |
| **Navegación** | React Navigation 7 (`native-stack`, `bottom-tabs`), `react-native-screens`, `react-native-safe-area-context` |
| **Estado y almacenamiento** | Zustand v5, `expo-sqlite` (BD relacional local), `expo-secure-store` (tokens seguros) |
| **Red y sincronización** | Axios, `@react-native-community/netinfo`, `date-fns`, `react-native-toast-message` |

---

## Módulos y flujo de navegación

El flujo de la aplicación guía al docente desde la autenticación hasta la gestión diaria por asignatura y periodo académico:

`Login` → `Selección de Materia` → `TeacherTabs`

| Pestaña / Módulo | Descripción |
| :--- | :--- |
| **Asistencia** (`attendance`) | Registro de asistencia diaria por sección/fecha, validación de ventanas de horario y replicación offline. |
| **Notas** (`grading`) | Ingreso y resumen de calificaciones por bloque/actividad y extensión de fechas de entrega. |
| **Conducta** (`behavior`) | Registro y consulta de incidentes conductuales con niveles de severidad. |
| **Horario** (`schedule`) | Visualización del horario semanal asignado al docente. |
| **Actividades** (`activities`) | Listado y seguimiento de actividades evaluativas de la asignatura activa. |
| **Sincronización y ajustes** (`sync`, `settings`) | Indicador/control de conectividad, cola de cambios pendientes y configuración de URL del servidor. |

---

## Arquitectura Offline-First y sincronización

- **Base de datos local SQLite (`docente.db`):** gestionada mediante un wrapper serializado con cola de operaciones y reintentos automáticos ante `SQLITE_BUSY` (`journal_mode=WAL`, `busy_timeout=10000`, `synchronous=NORMAL`).
- **Migraciones versionadas:** 9 migraciones (`v1`–`v9`) controladas mediante la tabla `schema_migrations`.
- **Cola de sincronización bidireccional:** las tablas locales incorporan `sync_version`, `sync_status`, `device_origin` y `uuid`. Los cambios locales se registran en `sync_queue` con claves de idempotencia y son procesados por `SyncManager` en lotes (`SYNC_BATCH_SIZE = 50`, intervalo mínimo `15s`, reintento automático cada `60s`).
- **Autenticación segura:** los tokens JWT se almacenan en `expo-secure-store` con restauración automática de sesión al iniciar la aplicación.
- **Nota sobre soporte Web:** `expo-sqlite` no está disponible en navegador; el proyecto utiliza una inicialización mock para evitar fallos en web, pero el objetivo principal es Android (API 26–34) e iOS.

---

## Requisitos e instalación

### Requisitos previos

- **Node.js 20+** y **pnpm** (obligatorio; `pnpm-workspace.yaml` fija overrides específicos como `lightningcss`).
- **Expo Go** en dispositivo físico o un emulador configurado (**Android SDK 34 / minSdk 26** o **Xcode / iOS Simulator**).
- Una instancia accesible de `EduManage_BACK` en la red local o emulador.

### Instalación

```bash
# 1. Clonar el repositorio (si trabajas de forma independiente)
git clone https://github.com/Jaguilars5/EduManage_APP.git
cd EduManage_APP

# 2. Configurar variables de entorno
cp .env.example .env

# 3. Instalar dependencias
pnpm install
```

---

## Variables de entorno

Copia [.env.example](.env.example) a `.env` y define la URL de `EduManage_BACK` según dónde ejecutes la app:

```env
# Emulador Android: http://10.0.2.2:8000
# Simulador iOS:    http://127.0.0.1:8000
# Dispositivo LAN:  http://<tu-ip-local>:8000
EXPO_PUBLIC_API_URL=http://192.168.1.100:8000
```

---

## Ejecución y scripts

```bash
pnpm start     # Inicia Metro en red LAN (:8081)
pnpm android   # Inicia Metro y abre en Android
pnpm ios       # Inicia Metro y abre en iOS
pnpm web       # Inicia en modo Web
```

> **Nota para macOS / Linux:** los scripts actuales en `package.json` utilizan la sintaxis `set EXPO_EDITOR=cursor&&` orientada a Windows. En macOS o Linux puedes iniciar Expo directamente con:
> ```bash
> pnpm exec expo start --host lan --port 8081
> ```

---

## Estructura del proyecto

```text
src/
├── app/
│   └── navigation/         # RootNavigator, TeacherTabs y navegadores por módulo
├── constants/              # Parámetros de BD, timeouts y umbrales de sincronización
├── features/
│   ├── activities/         # Listado y gestión de actividades
│   ├── attendance/         # Asistencia, ventanas de horario y replicación
│   ├── auth/               # Inicio de sesión y gestión de sesión
│   ├── behavior/           # Incidentes conductuales y severidades
│   ├── grading/            # Calificaciones, resúmenes y extensión de plazos
│   ├── schedule/           # Horario docente
│   ├── session/            # Selección de asignatura y periodo activo
│   ├── settings/           # Configuración local (URL de API)
│   └── sync/               # Cola de sincronización, registro de handlers y conectividad
└── shared/
    ├── api/                # Clientes HTTP compartidos (periodos, matrículas, asignaciones)
    ├── database/           # Conexión SQLite, migraciones y repositorios compartidos
    ├── services/           # Resolución dinámica de URL de API y utilidades base
    ├── store/              # Estado de sesión global (Zustand)
    ├── types/              # Tipos compartidos
    └── utils/              # Utilidades transversales
```

---

## Licencia

Distribuido bajo la licencia **MIT**. Consulta [LICENSE](LICENSE) para más detalles.
