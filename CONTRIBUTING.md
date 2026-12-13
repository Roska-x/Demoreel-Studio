# Contribuir a Demoreel Studio

¡Gracias por tu interés en contribuir a **Demoreel Studio**! Este proyecto es un fork open-source (MIT) de [phil65/demoreel](https://github.com/phil65/demoreel) extendido con interfaz web Studio, Fish Audio, gráficos animados, música con ducking, SFX y exportación para redes.

Cualquier mejora —corrección de bugs, nuevos gráficos/efectos, documentación, traducciones o integraciones— es bienvenida mediante **Pull Request**.

## Flujo de contribución

1. **Hacé un Fork** de `Roska-x/Demoreel-Studio` en GitHub.
2. **Cloná tu fork** y creá una rama descriptiva desde `master`:
   ```bash
   git clone https://github.com/<tu-usuario>/Demoreel-Studio.git
   cd Demoreel-Studio
   git checkout -b feat/mi-mejora
   ```
3. **Instalá dependencias y compilá**:
   ```bash
   npm ci
   npx playwright install chromium
   npm run build
   ```
   > Requisito del sistema: **Node.js >= 22.18** y **FFmpeg** disponible en el `PATH`.
4. **Hacé tus cambios** y probá localmente con Demoreel Studio:
   ```bash
   node dist/cli.js studio --port 4400 --dir ./out --open
   ```
5. **Verificá tipos y tests antes de subir**:
   ```bash
   npm run typecheck
   npm run build:lib
   npm test
   ```
6. **Subí tu rama y abrí un Pull Request** hacia `master` completando la plantilla del PR.

## Reglas del proyecto

- **TypeScript con sintaxis borrable (erasable syntax)**: todo `src/` usa extensiones `.ts` explícitas en los imports y sin `enum`, `namespace` ni *parameter properties* para poder ejecutarse directo con Node 22+, Bun y Vitest.
- **No editar `vendor/openscreen/`**: esa carpeta contiene archivos MIT sin modificar de OpenScreen; cualquier adaptación va en `renderer/` o `src/`.
- **Commits convencionales**: usá prefijos claros como `feat:`, `fix:`, `docs:`, `refactor:`, `test:` o `chore:`.
- **Cero secretos en git**: nunca subas API keys (`FISH_API_KEY`, etc.), cookies de sesión ni videos grabados (`out/`). Las credenciales se guardan localmente en `~/.config/demoreel/config.json`.
- **Cerrá recursos**: todo navegador de Playwright o servidor HTTP que se abra en tests o comandos debe cerrarse en un bloque `finally`.
- **Dependencias mínimas**: mantené `dependencies` lo más liviano posible.

## Ideas para contribuir

- Nuevos tipos de gráficos animados en `src/charts.ts` (área apilada, comparativa antes/después, mapa de progreso).
- Nuevos presets procedurales de SFX en `src/sfx.ts`.
- Mejoras de accesibilidad, atajos de teclado o drag-and-drop/resize en `src/studio-ui.ts`.
- Plantillas de escenarios listos para usar en `examples/`.
- Traducciones o mejoras de documentación.

## Reportar errores o proponer mejoras

Antes de trabajar en un cambio grande, abrí un **Issue** para alinear el enfoque y evitar trabajo duplicado.
