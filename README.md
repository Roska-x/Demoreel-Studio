# Demoreel Studio

> Fork y extensión de [**phil65/demoreel**](https://github.com/phil65/demoreel) (MIT, por Philipp Temminghoff), potenciado con **Demoreel Studio**: interfaz web local en tiempo real, edición de voz en timeline con Fish Audio, música multi-pista con auto-ducking, SFX procedurales, gráficos minimalistas animados a 30fps, subtítulos quemados, exportador vertical 9:16 y Google Colab.

Videos demo de producto como código ("videos as code"). Escribes un escenario corto de
Playwright y demoreel lo graba en Chromium headless, agrega un cursor suave y zoom automático
sobre cada clic o campo, y renderiza un MP4 con el exporter de
[OpenScreen](https://github.com/siddharthvaddem/openscreen). Sin grabador de pantalla: cambias el
guion y lo ejecutas otra vez, o pulís voces, música, gráficos y subtítulos desde **Demoreel Studio**.

Funciona junto al servidor MCP de demoreel, que se conecta con Claude Code, Cursor, OpenCode,
Antigravity y cualquier agente compatible con MCP.

![demo: grabado, con zoom y renderizado por demoreel](docs/assets/local-demo.gif)

[MP4 (960px)](docs/assets/local-demo.mp4) · contact sheet con marcas (generado por
[framesheet](https://github.com/phil65/framesheet) a partir de `marks.json`):

![contact sheet del video demo con marcas de clics, objetivos, zoom y captions](docs/assets/local-demo-sheet.png)

```ts
import { defineScenario } from "@phil65/demoreel";

export default defineScenario({
	name: "add-task",
	serve: "./demo-app", // o quita esto y usa scene.goto("https://tu-app.com")
	viewport: { width: 1920, height: 1080 },
	cssZoom: 1.5,
	async run(scene, { baseUrl }) {
		await scene.goto(`${baseUrl}/`);
		await scene.caption("Agrega una tarea en segundos", { duration: 3000 });
		await scene.type("#title", "Grabar el video demo");
		await scene.click("#add", { label: "agregar tarea" });
		await scene.highlight("#count");
	},
});
```

```bash
npx @phil65/demoreel run add-task.scenario.ts
# out/add-task/add-task.mp4, proyecto .openscreen, timeline.json, marks.json y contact sheet
```

## Cómo funciona

1. **Escenario:** un archivo `*.scenario.ts` describe la app y las acciones con Playwright.
2. **Grabación:** demoreel abre Chromium headless, captura frames por CDP screencast a un MP4 CFR
   y registra en paralelo acciones, cajas de targets, cursor, captions y cues de voz.
3. **Composición:** deriva zooms, recortes de inactividad, marcas y captions, y escribe el
   proyecto OpenScreen, `timeline.json` y `marks.json`.
4. **Render:** OpenScreen exporta el video; ffmpeg mezcla voz y música y escribe los subtítulos.
   Studio puede seguir cada fase en vivo.

## Novedades de esta versión

- **Demoreel Studio (5 paneles de post-producción)**: monitor en vivo, timeline interactiva de 5 carriles (`Zooms`, `Voz`, `Overlays`, `Música/SFX`, `Acciones`), edición instantánea de voz, música multi-pista, gráficos animados y exportación multi-formato en una app web local (negro obsidiana + `#B6FF00`).
- **Edición y regeneración de voz en el timeline (~2s)**: hacé clic en cualquier bloque de `Voz`, editá el texto, tiempo de inicio o velocidad, regenerá **solo ese cue** con Fish Audio o Edge TTS y re-mezclá el MP4 con `-c:v copy` (sin re-renderizar video), con alertas automáticas de solapamiento.
- **Música de fondo multi-pista + Auto-Loop + Auto-Ducking**: biblioteca persistente (`~/.config/demoreel/music/`) para subir MP3/WAV/M4A/OGG, armar playlists ordenadas con crossfade suave, repetir en bucle automático si el video es más largo y bajar el volumen suavemente cada vez que habla la narración (compatible con capítulos sueltos y videos unificados).
- **Sintetizador de efectos de sonido (SFX) sin licencias**: 7 presets procedurales 48kHz estéreo (`pop`, `whoosh`, `chime`, `sparkle`, `click`, `thud`, `ping`) con preview en vivo, inserción manual en playhead y **Auto-SFX** al aparecer zooms, clics, imágenes o métricas.
- **Gráficos minimalistas y métricas KPI animadas (horneado real 30fps)**:
  - **KPIs animados**: conteo numérico (`count-up`) + mini curva *sparkline* animada.
  - **Gráficos finos animados**: **Línea subiendo** (curva bezier con punto luminoso trazador), **Barras finas** (crecimiento escalonado) y **Pastel / Donut fino** (barrido radial + porcentaje central animado).
  - **5 paletas editoriales** (`Verde Flúor`, `Obsidian Gold`, `Bordó Franco`, `Arctic Glass`, `Papel Minimal`), **imágenes con efectos**, **drag-and-drop directo sobre el video** para posicionar y respaldo limpio `.base.mp4` para re-editar sin perder calidad.
- **Exportación Fase 2 (Redes y YouTube)**:
  - **Subtítulos quemados (Burn-in ASS)**: estilos `Neon Karaoke` (palabra activa en `#B6FF00`), `Minimalista` y `Editorial`.
  - **Exportador Vertical 9:16 (`1080×1920`)**: genera Reels, YouTube Shorts y TikToks con fondo difuminado elegante y subtítulos abajo.
  - **Capítulos YouTube automáticos**: timestamps listos para copiar (`00:00 Inicio`, etc.) desde clips o cues de voz.
  - **Zoom manual en playhead**: agregá o quitá regiones de zoom directo en el timeline.
- **Fish Audio TTS + Sitios y accesos**: voces clonadas o de biblioteca con caché SHA-256, bóveda local de credenciales (`~/.config/demoreel/config.json`, `0600`) con login headless/manual y reuso de cookies.
- **Google Colab + Token de acceso**: notebook listo en `colab/Demoreel_Studio_Colab.ipynb` para renderizar en la nube con ngrok + `DEMOREEL_STUDIO_TOKEN`, además de aceleración local **Intel QuickSync / VA-API**.

## Demoreel Studio

**Demoreel Studio** es una app web local que acompaña a demoreel. Sirve para monitorear
grabaciones en vivo lanzadas por cualquier agente MCP o por la CLI, revisar la timeline de un
clip, re-renderizar sin volver a grabar, unificar módulos, buscar voces de Fish Audio y
administrar accesos a sitios.

![Demoreel Studio: timeline interactiva, gráficos minimalistas animados, KPIs y panel Export](docs/assets/studio-charts.png)

### Levantar la app

```bash
# clonar este repositorio (incluye Demoreel Studio y todas las funciones nuevas)
git clone https://github.com/Roska-x/Demoreel-Studio.git
cd Demoreel-Studio
npm ci
npx playwright install chromium
npm run build

# iniciar Demoreel Studio
node dist/cli.js studio --port 4400 --dir ./out --open
```

Por defecto abre `http://127.0.0.1:4321` (o el puerto indicado con `--port`) y escucha **solo en
loopback**. El flag `--open` abre el navegador automáticamente; `--dir` agrega un directorio extra
al escaneo de clips (además de `./out`).

> Nota: `npx @phil65/demoreel` ejecuta el paquete npm original del proyecto base (sin Demoreel
> Studio). Para usar Studio y las extensiones de este fork, ejecutalo desde este repositorio con
> `node dist/cli.js studio ...`.

### Token de acceso para túneles

Studio está pensado para correr en tu máquina. Si necesitas exponerlo con ngrok, cloudflared o
similar, activa el token:

```bash
DEMOREEL_STUDIO_TOKEN=un-token-largo npx @phil65/demoreel studio
```

Abre una vez la URL de Studio (local o la del túnel) con `?token=un-token-largo`: Studio guarda
una cookie `HttpOnly`/`SameSite=Strict`, elimina el token de la URL y protege todas las rutas.
También acepta `Authorization: Bearer <token>` para integraciones.

### Las cuatro vistas principales y los 5 paneles del inspector

| vista | qué hace |
| --- | --- |
| **Studio & Timeline** | Monitor en vivo (SSE), modos Video final / Captura cruda / Contact sheet, timeline de 5 carriles (`Zooms`, `Voz`, `Overlays`, `Música/SFX`, `Acciones`), drag-and-drop de overlays sobre el reproductor, unificador de clips y los **5 paneles del inspector**: |
| ↳ `🎙️ Voz` | Clic en cualquier bloque de voz en la timeline para editar texto, inicio o velocidad y regenerar solo ese cue en ~2s (`-c:v copy`), agregar voces nuevas en playhead o borrar cues. |
| ↳ `🎵 Audio` | Biblioteca y playlist multi-pista de música de fondo con crossfade, auto-loop y auto-ducking + 7 SFX procedurales con preview y toggles Auto-SFX. |
| ↳ `✨ Gráficos` | KPIs animados con sparkline, gráficos finos animados (**Línea subiendo**, **Barras finas**, **Pastel / Donut**) e imágenes con efectos; preview a 60fps, drag-and-drop en el video y horneado real a 30fps. |
| ↳ `🎯 Zoom` | Agregar/eliminar zooms manuales en el playhead, configurar auto-zoom/trimIdle/HUD y lanzar **Rezoom & Render** + log de actividad en vivo. |
| ↳ `📤 Export` | Quemar subtítulos estilizados (`Neon Karaoke`, `Minimalista`, `Editorial`), exportar **Reel Vertical 9:16 (`1080×1920`)**, copiar **Capítulos YouTube** y descargar archivos generados. |
| **Sitios & Accesos** | Guarda sitios con URL principal, URL de login, correo/usuario, contraseña y notas. Permite login automático headless o login manual en ventana visible (2FA, OAuth, CAPTCHA) y guarda las cookies de sesión. |
| **Voces Fish Audio** | Busca voces de la biblioteca pública o tus voces clonadas, filtra por idioma/etiqueta, escucha una vista previa con la frase que quieras y elige voz, modelo, velocidad y latencia por defecto. |
| **API Key & Config** | Guarda la API key de Fish Audio (enmascarada), la voz por defecto y el modelo. La configuración es global y la comparten Studio, la CLI y todos los agentes MCP. |

### Cómo funciona

- **Configuración global compartida:** `~/.config/demoreel/config.json` (modo `0600`) guarda la
  API key de Fish, la voz/modelo por defecto y los sitios guardados. La leen Studio, la CLI y
  los servidores MCP de todos los agentes.
- **Sesiones:** `~/.config/demoreel/sessions/<sitio>.json` (modo `0600`) guarda el
  `storageState` de Playwright con las cookies del login.
- **Bus de telemetría en vivo:** cada `demoreel run` (desde la CLI o desde MCP) escribe
  `status.json`, `events.jsonl`, `live-frame.jpg` y `clips.json` en `~/.config/demoreel/live/`.
  Studio se suscribe por SSE y muestra el frame actual, la acción, el progreso del render y los
  clips terminados. Por eso puedes lanzar la grabación desde un agente en otra terminal y verla
  en Studio sin integración adicional.
- **Detección de clips:** Studio escanea `./out` y el directorio de `--dir`, lee `timeline.json`
  de cada clip y muestra duración, zooms, recortes, cues de voz y acciones.
- **Privacidad:** todo corre localmente. Las contraseñas nunca se envían al chat del agente ni
  se escriben en el escenario o en el video; la UI y las tools MCP solo exponen si el sitio
  tiene contraseña o sesión guardada, nunca el valor.

### Flujo recomendado

1. Abre Studio con `studio --open`.
2. Configura tu API key de Fish Audio y elige una voz (opcional: Edge TTS funciona sin claves).
3. Guarda tus sitios en **Sitios & Accesos** y prueba el login.
4. Conecta el servidor MCP en tu agente (siguiente sección).
5. Pídele al agente que grabe un módulo; míralo en vivo en Studio.
6. Revisa el contact sheet o un frame puntual y ajusta zooms/cortes con **Rezoom & Render**.
7. Selecciona los clips en la barra izquierda y usa **Unificar clips** para armar el video final.

## Conectar agentes por MCP

demoreel incluye un servidor MCP oficial sobre stdio (`demoreel mcp`) con 11 herramientas que
devuelven capturas PNG embebidas, contact sheets, frames a resolución completa y notificaciones
de progreso. El servidor comparte la configuración global de Studio, así que la API key, la voz y
los sitios se configuran una sola vez.

### Claude Desktop, Cursor y Antigravity

Usa la estructura `mcpServers` (Claude Desktop: `claude_desktop_config.json`; Cursor:
`~/.cursor/mcp.json` o `.cursor/mcp.json`; Antigravity: su configuración de MCP):

```json
{
  "mcpServers": {
    "demoreel": {
      "command": "npx",
      "args": ["-y", "@phil65/demoreel", "mcp"]
    }
  }
}
```

### Claude Code

```bash
claude mcp add demoreel -- npx -y @phil65/demoreel mcp
```

### OpenCode

La forma más simple es dejar que OpenCode escriba la configuración:

```bash
opencode mcp add demoreel -- npx -y @phil65/demoreel mcp
opencode mcp list
```

O configúralo a mano en `opencode.json` / `opencode.jsonc` (OpenCode V2):

```jsonc
{
  "$schema": "https://opencode.ai/config.json",
  "mcp": {
    "servers": {
      "demoreel": {
        "type": "local",
        "command": ["npx", "-y", "@phil65/demoreel", "mcp"]
      }
    }
  }
}
```

> En versiones anteriores de OpenCode, el servidor se declara directamente bajo `mcp`
> (`"mcp": { "demoreel": { "type": "local", "command": [...], "enabled": true } }`). El comando
> `opencode mcp add` genera el formato correcto para tu versión.

### Desde este repositorio (sin publicar)

Compila y apunta el comando a `dist/cli.js`:

```bash
npm run build
```

```json
{
  "mcpServers": {
    "demoreel": {
      "command": "node",
      "args": ["/ruta/absoluta/a/demoreel/dist/cli.js", "mcp"]
    }
  }
}
```

Para OpenCode con build local:

```bash
opencode mcp add demoreel -- node /ruta/absoluta/a/demoreel/dist/cli.js mcp
```

### Herramientas MCP

| tool | qué hace |
| --- | --- |
| `doctor` | Verifica Chromium, ffmpeg, GPU y framesheet. |
| `inspect_page` | Devuelve el árbol ARIA (YAML) y una captura PNG de una URL, o hace dry-run de un escenario y muestra el estado final o el fallo. Acepta `site` para cargar la sesión de un sitio guardado. |
| `dry_run_scenario` | Ejecuta el escenario en modo rápido (sin sleeps, ffmpeg ni archivos) para validar selectores y acciones. |
| `run_scenario` | Graba, compone, renderiza el MP4 (y GIF opcional) y devuelve el contact sheet inline. Acepta `site`, overrides de voz (`fish`), música, FPS, calidad y `render: false`. |
| `rezoom` | Recalcula zooms, recortes, keycaps y marcas desde `timeline.json`, sin volver a grabar. |
| `inspect_frame` | Extrae un frame PNG a resolución completa en un segundo exacto. |
| `export_gif` | Exporta un GIF optimizado con paleta de dos pasadas. |
| `list_fish_voices` | Busca voces de Fish Audio (biblioteca pública o tus voces con `self: true`). |
| `merge_clips` | Concatena clips en un MP4 continuo, fusiona subtítulos y genera contact sheet. |
| `list_saved_sites` | Lista sitios guardados y si tienen contraseña o sesión. Nunca devuelve contraseñas. |
| `login_saved_site` | Inicia sesión headless con las credenciales guardadas y cachea las cookies de sesión. |

### Loop de agente

1. `inspect_page` (URL o escenario) para descubrir selectores reales.
2. Escribir o ajustar el `*.scenario.ts`.
3. `dry_run_scenario` para validar todo en segundos.
4. `run_scenario` para grabar y renderizar.
5. Revisar el contact sheet con `inspect_frame` o `demoreel sheet`.
6. `rezoom` y volver a renderizar si hace falta.
7. `merge_clips` para unir los módulos.

Instala la skill incluida en Claude Code, Cursor, Codex o Antigravity:

```bash
npx skills add phil65/demoreel
```

## Fish Audio (voces)

La narración usa `@phil65/anyvoice` y por defecto funciona con **Edge TTS gratis**, sin API keys.
Fish Audio es opcional y aporta voces clonadas o de la biblioteca con calidad de estudio.

### Configurar tu API Key de Fish Audio

1. Crea tu API key en [fish.audio](https://fish.audio).
2. **Dónde colocarla (nunca dentro del repositorio):**
   - **Opción recomendada (desde la app):** abre Demoreel Studio → pestaña **API Key & Config**,
     pega tu `FISH_API_KEY` (`sk-fish-...`), elige el modelo (`s2.1-pro-free` en plan gratuito o
     `s3-pro` en plan pago) y guarda. Se almacena **fuera del repo**, en
     `~/.config/demoreel/config.json` con permisos `0600` (solo lectura/escritura para tu usuario).
   - **Opción por terminal (variable de entorno):**
     ```bash
     export FISH_API_KEY="sk-fish-tu-api-key"
     ```
   - **Opción en Google Colab:** agrega el secreto `FISH_API_KEY` en el panel **Secrets (🔑)** de
     Colab antes de ejecutar `colab/Demoreel_Studio_Colab.ipynb`.
3. Elige tu voz en Studio → **Voces Fish Audio** (buscador, preview con frase personalizada y
   selección en un clic), o consulta `list_fish_voices` desde tu agente MCP.
4. Usa el `reference_id` de la voz en tu escenario (o déjalo vacío para tomar la voz guardada en
   Studio):

```ts
export default defineScenario({
	name: "checkout",
	voice: {
		provider: "fish",
		voice: "<reference_id>",
		model: "s3-pro",
		speed: 1.05,
		latency: "normal", // "balanced" responde más rápido
		captions: "vtt",
	},
	async run(scene) {
		await scene.goto("https://tu-app.com/");
		await scene.say("Bienvenido. Veamos lo fácil que es cobrar.");
	},
});
```

También puedes sobrescribir la voz o el modelo sin editar el escenario:

```bash
demoreel run demo.scenario.ts --voice-provider fish --voice <reference_id> --voice-model s3-pro
```

### Variables de entorno

| variable | uso |
| --- | --- |
| `FISH_API_KEY` / `FISH_AUDIO_API_KEY` | API key de Fish Audio. |
| `FISH_VOICE_ID` / `FISH_REFERENCE_ID` | Voz por defecto (reference ID). |
| `FISH_MODEL` | Modelo por defecto (por ejemplo `s3-pro`). |
| `FISH_BASE_URL` | Endpoint alternativo de la API. |

La API key, la voz y el modelo también se guardan en `~/.config/demoreel/config.json` (modo
`0600`). Los audios sintetizados se cachean por SHA-256 en `.demoreel/voice-cache/`, así que
re-ejecutar un escenario solo sintetiza las líneas que cambiaron.

## Sitios guardados y logins

Guarda un sitio una sola vez en Studio → **Sitios & Accesos**. Después puedes reutilizar su
sesión en grabaciones, inspecciones y agentes sin poner credenciales en el código.

- **Login automático:** completa correo y contraseña en un Chromium headless y guarda las
  cookies.
- **Login manual:** abre una ventana visible para resolver 2FA, OAuth o CAPTCHA.
- **Uso en un escenario:** declara `site` para que demoreel cargue las cookies guardadas:

```ts
export default defineScenario({
	name: "mi-demo",
	site: "mi-sitio", // ID o nombre guardado en Demoreel Studio
	async run(scene) {
		await scene.goto("https://app.mi-sitio.com/");
		// ...
	},
});
```

- **Login dentro del escenario (fuera de cámara):** `await scene.loginWithSite("mi-sitio")`
  completa el formulario y guarda la sesión antes de empezar a grabar.
- **Desde MCP:** `list_saved_sites` muestra los sitios disponibles (sin contraseñas) y
  `login_saved_site` guarda la sesión. Las tools `inspect_page`, `dry_run_scenario` y
  `run_scenario` aceptan el parámetro `site`.
- **Alternativa por archivo:** `demoreel login <url>` guarda un `storageState` (por defecto
  `.demoreel/auth.json`) y se pasa con `--state .demoreel/auth.json`.

Los sitios y sesiones viven en `~/.config/demoreel/`; los archivos se escriben con permisos
`0600` y las contraseñas nunca se devuelven por MCP ni se incluyen en el escenario, los logs o el
video. Agrega `.demoreel/` a tu `.gitignore` si usas archivos de sesión locales.

## Unificar clips

Para recorridos de varios módulos, demoreel puede unir los clips en un solo video:

```bash
# carpetas de salida o MP4, en orden
demoreel merge out/intro out/caja out/stock --name demo-completa

# también acepta archivos MP4 sueltos
demoreel merge out/intro/intro.mp4 out/caja/caja.mp4 --out out/demo-completa.mp4
```

`demoreel merge` escribe `out/<nombre>/<nombre>.mp4`, un `.vtt` combinado con los tiempos de cada
clip y un contact sheet. Si todos los clips tienen el mismo tamaño y disposición de audio, usa
stream-copy (rápido y sin pérdida); si no, normaliza resolución, FPS y audio con ffmpeg. También
está disponible como `merge_clips` en MCP y como **Unificar clips** en Studio.

## Instalación

```bash
npm install -D @phil65/demoreel playwright
npx playwright install chromium      # Linux CI: npx playwright install --with-deps chromium
# ffmpeg con libx264 en PATH (o DEMOREEL_FFMPEG=/ruta/a/ffmpeg):
sudo apt install ffmpeg              # macOS: brew install ffmpeg
npx @phil65/demoreel doctor          # verifica Chromium, ffmpeg, GPU y framesheet
```

- Node >= 20.11 o Bun. Los escenarios TypeScript corren nativamente en Bun y en Node >= 22.18
  (type stripping; solo sintaxis erasable). En Node más viejo instala `tsx` o `jiti` junto al
  escenario (demoreel los detecta) o escribe el escenario como `.mjs`. En un paquete sin
  `"type": "module"`, nombra los escenarios TypeScript `*.mts`.
- `playwright` (o `playwright-core`) es una peer dependency; demoreel usa su Chromium.
- **GPU recomendada.** El render corre el pipeline WebGL (Pixi) + WebCodecs de OpenScreen en
  Chromium headless. demoreel detecta un backend GL por hardware (Vulkan/GL en Linux, Metal en
  macOS, D3D11 en Windows) y cae a SwiftShader con un aviso. Números aproximados para un demo de
  17 s: 1080p30 (default) ~77 s en una GPU AMD integrada, 1080p60 ~130 s, 720p30 ~35 s; el render
  por software es 10-20x más lento (sirve para borradores 640x360 y CI, no para 1080p).
- **Intel QuickSync / VA-API (opcional):** agrega `--vaapi` a `run`, `render` o `rezoom` para
  componer con `h264_vaapi` y ffmpeg. Usa `/dev/dri/renderD128`; si no existe, cae a x264. Es
  notablemente más rápido y mantiene la CPU fría en laptops.

### Desde el repositorio

```bash
git clone https://github.com/phil65/demoreel.git
cd demoreel
npm ci
npx playwright install chromium
npm run build
node dist/cli.js doctor
node dist/cli.js run examples/local-demo.ts --out out/local
```

Con Bun puedes ejecutar la CLI sin compilar la librería (`bun src/cli.ts run ...`), pero el
bundle del renderer (`npm run build:renderer`) sigue siendo necesario.

## CLI

```
demoreel run <scenario.ts|js>     graba, escribe el proyecto, renderiza el MP4 y el contact sheet
    --out DIR  --[no-]render  --[no-]sheet  --gif  --dry-run  --state FILE
    --fps 30  --quality medium|good|source  --[no-]gpu  --vaapi  --trim-idle
    --speed 1.5  --viewport 1280x720  --headed  -n 12  --framesheet auto|off  -v
    --voice-provider edge|openai|elevenlabs|gemini|cartesia|deepgram|fish
    --voice ID  --voice-model MODEL  --no-voice
    --music PATH|URL  --music-provider elevenlabs|gemini  --music-prompt TEXT  --no-music
demoreel studio                   abre la app local (monitor, timeline, clips, voces, config)
    --port 4321  --dir out  --open
demoreel merge <clip1> <clip2> [...]
    --out PATH  --name NAME  --[no-]sheet
demoreel inspect <url|scenario>   snapshot ARIA (+ screenshot opcional) de una página o del final de un escenario
    --screenshot FILE  --state FILE  --viewport 1280x800  --headed
demoreel login <url>              inicia sesión en Chromium visible y guarda storageState (.demoreel/auth.json)
    --state FILE  --viewport 1280x800
demoreel render <proyecto.openscreen> [--out FILE.mp4 --fps --quality --[no-]gpu --vaapi]
    --music ... --music-provider ... --music-prompt ... --no-music
demoreel rezoom <outdir>          recalcula zooms / cortes / keycaps / marcas desde timeline.json
    --max-depth 4  --lead 350  --hold 800  --no-auto-zoom  --options JSON
    --trim-idle  --idle-options '{"minMs":1500,"keepMs":600,"mode":"speed"}'  --show-keys  --render  --vaapi
demoreel validate <proyecto>      validateProjectData / normalizeProjectEditor de OpenScreen
demoreel sheet <video|outdir>     framesheet inspect --marks marks.json, o tiles con ffmpeg
demoreel frame <video|outdir> <seg> [--out FILE.png]  extrae un PNG full-res para revisar
demoreel gif <video|outdir>       [--out FILE.gif --width 960 --fps 12]  GIF optimizado para README
demoreel mcp                      inicia el servidor MCP oficial por stdio
demoreel init [dir] [--name NAME --url URL --js --force]   genera un escenario de ejemplo (+ una demo app)
demoreel doctor                   chequeo de entorno
```

Cada ejecución escribe en `out/<nombre>/`:

| archivo | qué es |
| --- | --- |
| `<nombre>.mp4` | El video renderizado (con audio AAC cuando usas `scene.say()` o música). |
| `<nombre>.vtt` | Subtítulos WebVTT alineados al video final (cuando hay voz). |
| `<nombre>.openscreen` | Proyecto OpenScreen v2: ábrelo en la app de OpenScreen para ajustar a mano y luego usa `demoreel render`. |
| `recording.mp4` + `.cursor.json` | Grabación CFR cruda y telemetría del cursor (formato sidecar de OpenScreen). |
| `timeline.json` | Qué pasó y cuándo: acciones, cajas objetivo, zooms, recortes, captions y tiempos. |
| `marks.json` | Lo mismo en el formato de [framesheet](https://github.com/phil65/framesheet/blob/main/schema/marks.schema.json), en coordenadas del video renderizado. |
| `framesheet/` o `<nombre>.sheet.png` | Contact sheet para revisar sin mirar el video. |

Studio detecta automáticamente estos directorios en `out/` (y en `--dir`) y los muestra en la
barra de clips. Los videos unificados no tienen `timeline.json`, pero quedan registrados como
clips para reproducir y volver a generar su sheet.

## API de escena

| método | qué hace |
| --- | --- |
| `goto(url)` | Navega (la primera llamada inicia la grabación). |
| `loginWithSite(siteIdOrName, { waitAfterMs, saveSession })` | Inicia sesión fuera de cámara con un sitio guardado en Studio y reutiliza/guarda su sesión. |
| `click(target, { zoom, label, navigates })` | Viaje de cursor eased, apunta, hace clic; por defecto hace zoom. |
| `select(target, value, { zoom, label })` | Se mueve a un `<select>` y elige una opción limpiamente. |
| `drag(from, to \| { dx, dy }, { duration, zoom })` | Arrastre a 60 Hz con seguimiento de cursor (canvas 3D, sliders, drag-and-drop). |
| `type(target, text, { clear, zoom })` | Hace clic en un campo y escribe con timing humano. |
| `hover(target, { dwell, zoom })` | Se mueve y descansa (sin zoom salvo que lo pidas). |
| `moveTo(target \| {x, y})` | Mueve el cursor, nada más. |
| `scroll(target \| { by: px })` | Scroll suave (de la página o del contenedor del target). |
| `press(key, { show, duration })` | Atajo de teclado (sintaxis de Playwright); keycap HUD opcional. |
| `pause(ms)` | Espera. |
| `caption(text, { duration, wait, animation })` | Caption overlay (anotación de texto de OpenScreen, nítida en cualquier zoom; animaciones `fade` / `rise` / `pop` / `typewriter`). |
| `say(text, [opts], [fn])` | Narración con `@phil65/anyvoice` (Edge TTS gratis por defecto, OpenAI, ElevenLabs, Gemini, Cartesia, Deepgram) o Fish Audio nativo (`provider: "fish"`, `FISH_API_KEY`); soporta `say(text, async (cue) => { await cue.at("palabra"); ... })` y subtítulos `.vtt`. |
| `zoom(target, { depth, duration, context, wait })` | Zoom explícito (tier entero `1..6`: 1.25x..5x) que sobrescribe los zooms automáticos. |
| `highlight(target, { duration, color, dim, badge, zoom })` | Contorno con spotlight opcional y badge de llamada. |
| `blur(target, { type, shape, intensity, mode, duration })` | Desenfoca o pixela (`type: "mosaic"`) UI sensible (alias `redact()`; los blurs DOM siguen scroll y zoom; por defecto `"end"`). |
| `arrow(target, { direction, color, duration })` | Dibuja una flecha vectorial nítida proyectada por la cámara de OpenScreen. |
| `image(src, { x, y, width, height, duration })` | Superpone una imagen local PNG/JPG/SVG/WebP o `data:image/...` en el canvas renderizado. |

`target` es una especificación accesible y estructurada (`{ role, name?, exact?, nth? }`,
`{ label, exact?, nth? }`, `{ placeholder, exact?, nth? }`, `{ text, exact?, nth? }`,
`{ testId, nth? }`, `{ css, nth? }`), un selector CSS/Playwright o un `Locator`. Por ejemplo:
`scene.click({ role: "button", name: "Guardar" })`. Se usa el primer match visible (o el `nth`
visible indicado) y se scrollea a la vista si hace falta; los targets estructurados generan
labels legibles por defecto en `timeline.json` y `marks.json`. `scene.page` es la página cruda de
Playwright.

Opciones de escenario: `viewport`, `cssZoom` (texto más nítido: layout a menor tamaño y escala),
`serve` (directorio estático servido en `ctx.baseUrl`, para usar `scene.goto("/")`),
`redact` (selectores CSS desenfocados antes del frame 0), `storageState` (JSON de Playwright,
relativo al archivo del escenario), `site` (ID/nombre de un sitio guardado en Studio, carga su
sesión automáticamente), `colorScheme`, `seed`, `pacing`
(`speed`, `beforeAction`, `afterClick`, `typeDelay`, ...), `zoom` (`maxDepth`, `leadMs`,
`holdMs`, `auto`, ...), `look`
(`wallpaper`, `padding`, `borderRadius`, `shadowIntensity`, `showBlur`, `crop`, `aspectRatio`,
`captionPosition`, `captionFontSize`, `captionAnimation`, `showKeys`, `watermark`), `cursor`
(`size`, `clickBounce`, `smoothing`, `motionBlur`, `show`), `clickRipple`, `trimIdle`
(`true` o `{ minMs, keepMs, mode, speed, ignoreFrames }`),
`voice` (`{ provider: "edge" | "openai" | "elevenlabs" | "gemini" | "cartesia" | "deepgram" | "fish", voice, model, language, speed, pitch, volume, instructions, latency, temperature, topP, sampleRate, gapMs, padMs, captions: "vtt" | "burned" | "off", cacheDir }`),
`music` (`"./bed.mp3"`, `"https://..."`, o `{ src?, provider?: "elevenlabs" | "gemini", prompt?, model?, instrumental?, volume?, duck?, fadeInMs?, fadeOutMs?, loop?, startOffsetMs?, cacheDir? }`).

### Narración (`scene.say`)

Agrega voz sincronizada sin API keys (por defecto Edge Neural TTS vía `@phil65/anyvoice`, con
caché SHA-256 en disco para que re-ejecutar solo sintetice las líneas editadas):

```ts
export default defineScenario({
	name: "checkout",
	voice: { provider: "edge", voice: "es-AR-TomasNeural", speed: 1.05 },
	async run(scene) {
		await scene.goto("http://localhost:3000/");
		// Beat independiente: espera automáticamente la duración exacta del audio
		await scene.say("Bienvenido. Veamos cómo pagar en dos clics.");
		// Narra mientras actúa: espera si las acciones terminan antes que la voz, sin superponer
		await scene.say("Elige el plan Pro y toca Pagar.", async (cue) => {
			await cue.at("Pro", -150);
			await scene.select({ label: "Plan" }, "pro");
			await cue.at("Pagar", -150);
			await scene.click({ role: "button", name: "Pagar" });
		});
	},
});
```

- `demoreel run --dry-run` calienta la caché de voz e informa la duración de cada cue antes de
  grabar.
- `trimIdle` protege cada cue de voz al recortar silencios muertos.
- `demoreel render` / `demoreel rezoom --render` copian el stream H.264 de OpenScreen
  (`-c:v copy`), mezclan los cues en AAC en los tiempos post-recorte y escriben `<nombre>.vtt`.
- Puedes cambiar proveedor o voz sin editar el escenario:
  `--voice-provider fish --voice <reference_id> --voice-model s3-pro` o `--no-voice`.

### Música de fondo (`music`)

Agrega una pista local, una URL HTTP(S) cacheada o un bed instrumental generado por IA
(ElevenLabs Music con `ELEVENLABS_API_KEY` o Google Lyria con `GEMINI_API_KEY`). La pista se
loopea/recorta a la duración del video, hace fade in/out y **baja automáticamente (ducking) bajo
los cues de `scene.say()`** en el mismo paso de ffmpeg con `-c:v copy`:

```ts
export default defineScenario({
	name: "launch",
	// Archivo o URL (cacheada en disco):
	music: { src: "./bed.mp3", volume: 0.18, duck: 0.3, fadeInMs: 800, fadeOutMs: 1500 },
	// O generada por IA (caché SHA-256 por prompt + bucket de 5 s):
	// music: { provider: "elevenlabs", prompt: "minimal upbeat lo-fi synth, instrumental" },
	// music: { provider: "gemini", prompt: "warm clean acoustic tech background" },
	async run(scene) { /* ... */ },
});
```

Override por CLI o MCP sin editar el escenario: `--music ./bed.mp3`,
`--music-provider elevenlabs --music-prompt "..."` o `--no-music` (funciona en `run` y `render`).

Biblioteca: `recordScenario`, `dryRunScenario`, `resolveStorageState`, `deriveZoomRegions`,
`deriveIdleRegions`, `buildProject`, `buildCursorData`, `buildMarks`, `renderProject`,
`validateProject`, `rezoom`, `reviewSheet`, `extractFrame`, `exportGif`, `mergeClips`,
`startStudio`, `autoLoginSite`, `manualLoginSite`, `searchFishVoices`, `createMcpServer`, todas
tipadas (`dist/index.d.ts`).

### Inspeccionar antes de escribir el escenario

Antes de grabar, inspecciona una URL para ver su árbol ARIA (y opcionalmente guardar un PNG) y
elegir targets exactos por role/name o texto sin adivinar:

```bash
npx @phil65/demoreel inspect https://tu-app.com --screenshot page.png
```

Luego valida el escenario con un dry-run rápido (sin sleeps, animación de cursor, ffmpeg ni
archivos de salida):

```bash
npx @phil65/demoreel inspect demo.scenario.ts --screenshot end.png   # dry-run + ARIA del estado final
npx @phil65/demoreel run demo.scenario.ts --dry-run                  # dry-run con resumen por acción
```

Si un paso falla, `demoreel inspect` indica qué acción falló y sigue imprimiendo el snapshot ARIA
(y escribe `--screenshot`) en el momento del fallo.

## Cómo se derivan el cursor y el zoom

- **Cursor:** cada acción de Scene mueve el mouse real por una curva Bézier eased, ligeramente
  arqueada (duración según la ley de Fitts, jitter con seed, así que re-ejecutar produce el mismo
  movimiento). Las posiciones se muestrean a ~60 Hz en el reloj de grabación (timestamps de los
  frames del screencast CDP) con el tipo de cursor (flecha / pointer / text según el CSS del
  elemento) y los eventos de clic, y se escriben como telemetría de cursor de OpenScreen.
  OpenScreen dibuja el cursor en el export (smoothing, click bounce, motion blur), por eso se
  mantiene nítido bajo zoom.
- **Zoom:** cada clic / type (y hover con `zoom: true`) registra la caja del target. La
  profundidad es el nivel más profundo de los seis de OpenScreen (1.25x a 5x) en el que la caja
  todavía ocupa el 80% del ancho y el 50% del alto de la vista (limitado por `zoom.maxDepth`,
  default 3). Las regiones empiezan `leadMs` antes de que llegue el cursor (OpenScreen hace ease
  in en ~1.5 s), se mantienen `holdMs` después de la acción, se fusionan con la siguiente acción
  cuando la unión sigue haciendo zoom y, si no, encadenan para que OpenScreen haga pan en lugar
  de alejarse y acercarse. Scroll y navegación terminan un zoom. El foco se convierte a
  coordenadas de stage de OpenScreen (con padding) y se clampa para que el zoom nunca muestre
  wallpaper.
- **Anchors:** pon `data-demoreel-zoom` en un contenedor para hacer zoom sobre él cuando una
  acción apunta a algo adentro (`="2"` fuerza profundidad 2, `="off"` desactiva el zoom ahí).
- **Recorte de inactividad** (`trimIdle: true` o `--trim-idle`): los tramos sin acción,
  movimiento de cursor, caption, transición de zoom o cambio visual se recortan a `keepMs` con
  regiones de recorte de OpenScreen (o se aceleran con `mode: "speed"`). `timeline.json` conserva
  los tiempos de grabación; `marks.json` usa tiempos del video final.
- **Captions:** van abajo salvo que tapen un target activo en ese momento; en ese caso suben
  arriba (`look.captionPosition: "auto"`, o fuerza `"top"` / `"bottom"`).

## Limitaciones

- **Sin captura HiDPI:** el screencast de Chromium entrega frames en píxeles CSS e ignora
  `deviceScaleFactor`. Usa `cssZoom` (páginas que controlas) o un viewport más grande para texto
  nítido.
- **Grabación en tiempo real:** un escenario tarda lo que dura el video (más encode y render).
- **GPU recomendada** para renderizar; `--vaapi` acelera el render en Intel QuickSync cuando
  `/dev/dri/renderD128` está disponible.
- En Linux, la vista previa de la GUI de OpenScreen no muestra el overlay del cursor para
  proyectos importados; el export (y el render de demoreel) sí.
- No se captura audio del sistema ni de la aplicación: la voz y la música se agregan por TTS y
  muxing. Webcam, overlays de cámara y grabaciones multi-pestaña no están soportados.
- Studio está pensado para correr en tu máquina (loopback). Para exponerlo, usa
  `DEMOREEL_STUDIO_TOKEN`.

## Contribuir

¡Las contribuciones son bienvenidas! Podés abrir un Issue para reportar bugs o proponer ideas, o
hacer un Fork y enviar un Pull Request hacia `master`. Consultá [CONTRIBUTING.md](CONTRIBUTING.md)
para ver cómo levantar el entorno local, correr los tests y seguir las convenciones del proyecto.

## Licencia y créditos

MIT (ver [LICENSE](LICENSE)).

- **Proyecto base:** fork de [phil65/demoreel](https://github.com/phil65/demoreel) (Copyright © 2026
  Philipp Temminghoff, licencia MIT).
- **Motor de export:** el renderer precompilado incluye código sin modificar de
  [OpenScreen](https://github.com/siddharthvaddem/openscreen) (MIT) y paquetes npm listados en
  [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) (textos de licencia en `licenses/`).
