# Arquitectura

## Separación

- `index.html` y `css/hud.css`: presentación pública.
- `admin.html` y `css/admin.css`: panel de Game Master.
- `js/core/timer.js`: formato y cálculo independiente de pestañas.
- `js/core/gameState.js`: modelo serializable y reglas de revisión.
- `js/core/storage.js`: persistencia local.
- `js/core/communication.js`: transporte mediante `BroadcastChannel`.
- `js/controllers/hudController.js`: receptor de estado y presentación.
- `js/controllers/adminController.js`: autoridad administrativa y mutaciones.
- `config/`: valores provisionales de juego, tema y catálogo futuro.
- `docs/`: requisitos, arquitectura y hoja de ruta.
- `tests/`: pruebas del núcleo reutilizable.

## Estado serializable

Campos principales:

- `version`: versión del esquema.
- `status`: `idle`, `running`, `paused` o `finished`.
- `initialDurationMs`: duración inicial de la sesión.
- `remainingMs`: tiempo restante conservado durante pausa o estado inactivo.
- `endAt`: plazo absoluto de ejecución; es `null` fuera de marcha.
- `revision`: contador monotónico para ignorar estados antiguos.
- `sessionId`: identificador único de la sesión.
- `updatedAt`: marca temporal de actualización.

## Sincronización

El Game Master publica estados completos. El HUD solicita estado al abrirse. Las pestañas usan el mismo canal `BroadcastChannel`. Las revisiones más altas prevalecen; empates se resuelven por `updatedAt`.

Solo se admite un Game Master por origen/navegador/perfil. La presencia incluye un identificador de pestaña y hora de apertura. Al detectar otro panel, la pestaña posterior queda en modo lectura.

## Reloj

Durante marcha, el valor verdadero se calcula con `endAt - Date.now()`. Los intervalos de renderizado son únicamente visuales y no modifican la cuenta.

## Persistencia y recuperación

El estado completo se guarda en `localStorage`. Al recargar, HUD y panel recuperan el estado. El HUD puede seguir mostrando el plazo recibido aunque el panel cierre. Al finalizar, no se permite ajustar o iniciar desde HUD.
