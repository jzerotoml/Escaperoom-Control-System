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

## Infraestructura de eventos de Fase 2

- `js/core/config.js`: carga JSON, aplica el tema validado y valida el catálogo de eventos.
- `js/events/eventManager.js`: registro de tipos, ejecución activa única, timeout, finalización y cancelación.
- `js/events/overlayController.js`: capa visual independiente que muestra y restaura contenido sobre el HUD.
- `js/events/handlers/messageHandler.js`: implementación demostrativa de eventos de texto.
- `js/events/handlers/optionalMediaHandlers.js`: contratos reservados para tipos multimedia y visuales que se implementarán después.
- `js/events/handlers/`: ubicación de manejadores independientes por tipo.

Los eventos son efímeros: se transmiten mediante el canal existente, no se aplican desde `localStorage` y no modifican el estado del temporizador. El HUD restaura su contenido mediante cancelación, finalización o un watchdog local.

El modo clásico deshabilita eventos. El modo inmersivo habilita el catálogo configurado. El modo se conserva en una clave local separada del estado de partida.

## Infraestructura multimedia de Fase 3

- `js/core/mediaStorage.js`: almacena archivos y metadatos en IndexedDB.
- `js/media/audioManager.js`: canales de audio, reproducción y ducking ambiental.
- `js/media/libraryController.js`: espacios dinámicos y operaciones CRUD por biblioteca.
- `js/media/fragmentState.js`: progreso persistente de fragmentos.
- IndexedDB comparte los archivos entre el Game Master y el HUD del mismo origen.
- Las Object URLs se crean al reproducir y se revocan al reemplazar, detener o cerrar la página.
- El reproductor de vídeo vive en el HUD; las voces y efectos viven en el panel administrativo.
- El modo de etapas se prepara mediante `config/stages.json` y permanece desactivado.
