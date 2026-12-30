# <img src="public/favicon.svg" width="28" height="28" alt="DevRewind" align="absmiddle" /> DevRewind

CLI local (**0 dependencias en runtime**, Node `>=20` y `git` en `PATH`) que genera un **recap anual interactivo** de tu actividad Git, tecnologías y hábitos de código analizando tus repositorios locales, con una UI estática en **Vanilla TypeScript + Vite** (tipografía **Geist Pixel Square** + **Geist Variable**, tema **Dark / Light** e iconos oficiales **Devicon** servidos 100% en local).

## Características

- **Privacidad estricta (100% offline)**: ningún dato sale de tu computador. El servidor se enlaza exclusivamente a `127.0.0.1` (nunca `0.0.0.0`), protege el acceso con un token efímero por sesión (`?key=`), valida `Host`/`Origin`/`Sec-Fetch-Site`, aplica CSP 100% offline y sirve los 79 SVGs de tecnologías desde `dist/icons/`. El payload inyectado solo contiene tecnologías, conteos agregados (diarios, mensuales y por hora), nombre para mostrar y número de repos (nunca nombres/rutas de repos, mensajes de commit ni correos).
- **Recap anual de tecnologías y hábitos (`#stackSection`)**:
  - **Podio Top 3 (`#1`, `#2`, `#3`)** con las tecnologías líderes del período, porcentaje de cuota, `commits · repos` e iconos oficiales.
  - **Pulso mensual (`Ene → Dic`)** con 12 columnas de bloques coloreadas según la tecnología `#1` dominante de cada mes, mes pico y tooltips detallados.
  - **Horario de código (`24h`)** dividido en 4 franjas (`Madrugada`, `Mañana`, `Tarde` y `Noche`) usando la hora local real de cada commit, con hora pico exacta y desglose hora por hora.
  - **Uso por tecnología (`3×52`)** con cuota real del período (`50%` commits + `50%` líneas, excluyendo `Git`), mostrando `commits · repos` e iconos locales.
- **Actividad Git local (`#githubSection`)**:
  - **Regularidad (`S / A / B / C / D`)** con barra verde `7×52` e iconos pixel-art de 24×24.
  - **KPIs `3×2`** (Contribuciones, Días activos, Semanas activas, Racha actual, Racha máxima y Día pico).
  - **Calendario interactivo `7×53`** con navegación por teclado (`Arrow*`, `Home`, `End`, `Escape`) y tooltips flotantes.
  - **Actividad por día de la semana (`Lun–Dom`)** con mini barras inclinadas (`2×28`).
- **Filtrado inteligente por año**: por defecto analiza el año en curso (ej. `2026`), lista en el checklist solo los repos con commits tuyos en ese año y oculta el selector redundante en la web. Usa `--year all` para abarcar los últimos 24 meses con selector interactivo de años.

## Uso

```bash
# Construir y ejecutar localmente (abre el checklist interactivo y el navegador)
npm run cli -- --dir ~/Dev/Proyectos

# O directamente una vez compilado con npm run build:cli
node dist/cli.js --dir ~/Dev/Proyectos
node dist/cli.js --dir ~/Dev/Proyectos --year 2025
node dist/cli.js --dir ~/Dev/Proyectos --year all
node dist/cli.js --dir ~/Dev/Proyectos --author personal@mail.com --author trabajo@empresa.com --yes
node dist/cli.js --dir ~/Dev/Proyectos --json
```

```bash
# Ejecutar directamente sin instalar (recomendado)
npx devrewind --dir ~/Dev/Proyectos

# O instalar globalmente
npm install -g devrewind
devrewind --dir ~/Dev/Proyectos
```

### Flags del CLI

| Flag | Descripción |
|---|---|
| `--dir <ruta>` | Directorio raíz donde buscar repos `.git` (por defecto: `cwd`) |
| `--depth <n>` | Profundidad máxima de búsqueda (por defecto: `3`) |
| `--author <email>` | Correo de autor adicional (repetible) |
| `--year <YYYY\|all>` | Filtra repos y análisis a un año (por defecto: año actual; `all` para últimos 24m) |
| `--port <n>` | Puerto local en `127.0.0.1` (por defecto: `7420`, con fallback automático) |
| `--no-open` | No abre el navegador automáticamente |
| `-y, --yes` | Selecciona todos los repos encontrados sin preguntar |
| `--json` | Imprime el JSON agregado por `stdout` y sale sin levantar servidor |
| `-v, --version` | Muestra la versión |
| `-h, --help` | Muestra la ayuda |

El servidor se cierra con `Ctrl+C` (`SIGINT`/`SIGTERM`) o automáticamente tras 1 hora sin peticiones.

## Estructura del proyecto

```text
DevRecap/
├── LICENSE                     # Licencia MIT
├── index.html                  # UI local del recap (#stackSection + #githubSection)
├── vite.config.ts              # Build estático con rutas relativas (base: './')
├── tsconfig.json               # Configuración estricta de TypeScript (UI)
├── tsconfig.cli.json           # Configuración estricta de TypeScript (CLI)
├── scripts/
│   └── build-cli.mjs           # Empaqueta dist/cli.js, copia SVGs a dist/icons/ y compila tests
└── src/
    ├── main.ts                 # Bootstrap local, tema Dark/Light y lectura de payload inyectado
    ├── styles/
    │   ├── fonts.css           # @font-face para Geist Pixel Square y Geist Variable
    │   └── app.css             # Tokens Dark/Light, scroll reveal one-shot y layout
    ├── shared/
    │   ├── blockGrid.ts        # Grillas inclinadas (7x52, 3x52, 2x28) y animaciones numéricas
    │   ├── pixelIcons.ts       # Iconos pixel-art 24x24 (regularidad y controles)
    │   └── reveal.ts           # IntersectionObserver one-shot (unobserve)
    ├── profile/
    │   ├── types.ts            # Tipos del perfil técnico y skills
    │   └── catalog.ts          # Catálogo (+75 tecnologías) resuelto a iconos SVG locales
    ├── skills/
    │   ├── types.ts            # Tipos de tecnologías, series mensuales y horario 24h
    │   ├── recapInsights.ts    # Cálculo puro de Podio Top 3, pulso mensual y franjas horarias
    │   ├── seniority.ts        # Utilidad de respaldo para etiquetas de nivel
    │   └── section.ts          # Renderizado de #stackSection (podio, pulso, horario y tecnologías)
    ├── github/
    │   ├── types.ts            # Tipos de contribuciones, regularidad y estadísticas locales
    │   ├── stats.ts            # Cálculo puro de rachas, regularidad (S-D) y desglose semanal
    │   ├── calendar.ts         # Calendario 7x53, delegación de eventos, teclado y tooltip
    │   └── section.ts          # Controlador de #githubSection en modo Git local
    └── cli/
        ├── types.ts            # Contrato LocalDevRecapPayload
        ├── discover.ts         # Identidad Git y descubrimiento de repos (.git dir/archivo)
        ├── scan.ts             # Parser git log (%aI), evidencia por manifiesto, meses, horas y calendario
        ├── score.ts            # Cuota real de uso por tecnología y construcción del payload
        ├── server.ts           # Servidor HTTP 127.0.0.1, ?key=, CSP offline y apertura de navegador
        ├── ui.ts               # Aviso de privacidad, checklist interactivo y spinner con fallback
        ├── main.ts             # Entrypoint y flags del CLI
        └── *.test.ts           # Suite de pruebas con node --test
```

## Desarrollo local

```bash
npm install
npm run typecheck  # Verifica tipos de la UI y del CLI
npm run build:cli  # Compila la UI, dist/cli.js y copia todos los SVGs locales
npm run cli        # Ejecuta build:cli y arranca el CLI local
npm test           # Compila y ejecuta todas las pruebas con node --test
```

## Licencia

MIT © Dixon Guerrero
