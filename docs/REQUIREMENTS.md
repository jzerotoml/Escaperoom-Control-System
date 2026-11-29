# Requisitos

## Alcance de Fase 1

### Funcionales

- Temporizador configurable, iniciado en 45 minutos por defecto.
- Inicio, pausa, reanudación, reinicio y ajustes positivos/negativos.
- Finalización automática al llegar a cero.
- Bloqueo de acciones de juego una vez finalizada la partida.
- Estado persistente en `localStorage` y recuperación al recargar.
- Sincronización entre HUD y Game Master mediante `BroadcastChannel`.
- Solicitud/respuesta del estado inicial y control de revisiones.
- Un único escritor administrativo recomendado y advertencia ante paneles múltiples.

### No funcionales

- HTML, CSS y JavaScript nativos con módulos ES.
- Sin dependencias externas ni proceso de compilación.
- Compatible con GitHub Pages y servidor HTTP local.
- Uso exclusivo de rutas relativas.
- Sin imágenes, vídeos, audio ni fuentes externas obligatorias.
- Tema oscuro y rojo legible en proyección 16:9.
- Sin animaciones intensas ni destellos.

## Decisiones provisionales

- Tema: Proyecto NÉMESIS.
- Duración: 45 minutos.
- Fragmentos: siete, sin lógica de victoria automática en esta fase.
- Activación: manual.
- Autoridad: una pestaña de Game Master.
- Sin autenticación ni sincronización entre dispositivos.

## Criterios de aceptación de Fase 1

- El panel controla el HUD sin recargar.
- Un HUD tardío recibe el tiempo correcto.
- Los límites negativos no producen tiempos negativos.
- Pausar, reanudar y ajustar funcionan sin intervalos duplicados.
- Recargar conserva la sesión.
- El reloj usa plazo absoluto y no deriva al volver una pestaña del segundo plano.
- Localhost funciona sin Internet.

## Alcance de Fase 2

- Configuración separada para juego, tema y eventos.
- Catálogo validado sin bloquear la partida ante datos ausentes o inválidos.
- Modos clásico e inmersivo sin modificar el motor.
- Registro de manejadores por tipo.
- Una sola intervención activa.
- Timeout configurable y restauración automática.
- Overlay independiente sobre el HUD.
- Evento demostrativo de mensaje sin recursos externos.
- Cancelación manual y finalización manual desde el Game Master.
- Recursos multimedia opcionales y tipos reservados sin reproducción activa.

## Alcance de Fase 3

- IndexedDB para almacenamiento persistente de archivos y metadatos.
- Audio ambiental controlado desde el Game Master.
- Bibliotecas dinámicas de vídeo, voz y efectos.
- Volúmenes independientes y ducking ambiental.
- Fragmentos configurables con sincronización y persistencia.
- Selección aleatoria manual de recursos y eventos habilitados.
- Efectos visuales temporales, cuenta falsa y secuencias de finalización.
- Etapas preparadas pero desactivadas.
- Controles de emergencia para restaurar HUD y detener reproducciones.
