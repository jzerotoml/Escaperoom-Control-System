# EscapeRoom-Control-System — instrucciones para el agente

## Objetivo y contexto
Desarrollar una aplicación web modular para controlar un Escape Room presencial. La entrega mínima es un temporizador con HUD personalizable y panel de Game Master independiente. La primera temática provisional es Proyecto NÉMESIS: El código de los siete (laboratorio clandestino, IA antagonista, negro/rojo/gris, 45 minutos y siete fragmentos configurables). No acoplar el motor a esta temática. Los recursos de voz y video de los compañeros pueden llegar tarde o no llegar.

## Reglas de trabajo
- Trabajar en el repositorio existente, inspeccionar primero `git status`, archivos y documentación; conservar cambios ajenos. No asumir que los archivos vacíos ya están implementados.
- Usar HTML, CSS y JavaScript nativo (módulos ES), sin frameworks, backend, base de datos, dependencias CDN ni proceso de compilación. Compatible con GitHub Pages y servidor HTTP local (`python -m http.server 8000`). Usar rutas relativas compatibles con subdirectorios.
- Ejecutar las tres fases en orden. Dentro de cada fase avanzar por tareas pequeñas, probar y actualizar documentación. Al finalizar cada fase, entregar informe de archivos, pruebas realizadas, resultados, limitaciones y pendientes; esperar aprobación antes de iniciar la siguiente. No declarar pruebas no ejecutadas como exitosas.
- No hacer commits, push, cambios de ramas, releases ni despliegues sin autorización explícita. Sugerir mensaje de commit al cierre de cada fase. No borrar archivos existentes sin justificación.
- Mantener README.md (instalación, ejecución, controles), docs/REQUIREMENTS.md, docs/ARCHITECTURE.md y docs/ROADMAP.md actualizados. Marcar tareas completadas únicamente tras verificarlas. Eliminar .gitkeep cuando su carpeta tenga contenido real.
- Priorizar simplicidad y estabilidad. No generar ni descargar multimedia de terceros; usar recursos entregados y autorizados. No publicar secretos ni recursos sin permiso.

## Estructura objetivo (crear archivos cuando se necesiten)
```text
index.html                  # HUD público
admin.html                  # Game Master
css/                        # hud.css, admin.css, effects.css
js/core/                    # timer.js, gameState.js, communication.js, storage.js
js/controllers/             # hudController.js, adminController.js
js/events/                  # eventManager.js y manejadores independientes
config/                     # game.json, theme.json, events.json
assets/{images,videos,audio,fonts}/
docs/{REQUIREMENTS,ARCHITECTURE,ROADMAP}.md
tests/
```

## Dirección artística y criterios de diseño (obligatorios desde Fase 1)
La primera temática es Proyecto NÉMESIS: El código de los siete. La dirección artística es un laboratorio clandestino, tecnológico, industrial, oscuro y de suspenso; el HUD debe parecer una terminal de control de la IA NÉMESIS v2.0, no un cronómetro genérico. La temática es provisional e intercambiable.

### Paleta de referencia
| Variable CSS | Color | Uso |
|---|---|---|
| `--color-bg` | `#080808` | Fondo principal |
| `--color-panel` | `#141414` | Paneles y superficies |
| `--color-primary` | `#FF2020` | Reloj, indicadores y acentos |
| `--color-secondary` | `#8B0000` | Bordes y detalles decorativos |
| `--color-text` | `#E0E0E0` | Texto principal |
| `--color-muted` | `#A0A0A0` | Texto secundario |
| `--color-success` | `#4ADE80` | Confirmaciones y victoria |
| `--color-warning` | `#FFB020` | Advertencias administrativas |

Centralizar colores, tipografías y estilos de tema mediante variables CSS desde Fase 1; en Fase 2 permitir sobrescribirlos desde `theme.json` con valores validados. No usar rojo oscuro para texto esencial. Los colores de éxito y advertencia son auxiliares, no dominantes. No comunicar estados exclusivamente mediante color.

### HUD de participantes (`index.html`)
- Diseñar para proyección 16:9 y pantalla completa, con márgenes seguros, adaptación a otras resoluciones y sin desplazamiento en pantallas habituales de escritorio.
- Encabezado: PROYECTO NÉMESIS / EL CÓDIGO DE LOS SIETE y estado del sistema. Pie: NÉMESIS v2.0 / ACCESO RESTRINGIDO. Estos textos deben ser sustituibles por otra temática.
- Reloj centrado, dominante, rojo y de alto contraste; números tabulares, estilo digital de siete segmentos si se dispone de una fuente local autorizada, con alternativa monoespaciada del sistema. Usar tamaños fluidos y evitar saltos de ancho al cambiar cifras.
- Etiqueta TIEMPO RESTANTE, barra de progreso y estado de sesión claramente legibles desde el fondo del salón. Decoración discreta: líneas técnicas, bordes angulares, textura de escaneo tenue y detalles metálicos opcionales mediante CSS; no competir con el reloj.
- Sin botones administrativos visibles durante la proyección. No depender de imágenes, fuentes remotas, videos ni sonidos para conseguir la estética básica. Alertas críticas con texto, contraste y cambios suaves; sin destellos rápidos.
- Reservar espacio flexible para indicadores de fragmentos y mensajes cuando se habiliten en fases posteriores; no mostrar funciones inexistentes como activas.

### Panel Game Master (`admin.html`)
- Interfaz oscura coherente con el tema, pero priorizar claridad operativa frente a decoración. Reloj real siempre visible, estado de conexión del HUD, duración y controles agrupados por función.
- Acciones principales diferenciadas de acciones destructivas o penalizaciones; etiquetas explícitas, confirmación de reinicio y controles accesibles por teclado. Mantener legibilidad sin depender del color.
- En fases 2 y 3 incorporar selector de modo, catálogo de intervenciones, control multimedia y cancelación de emergencia, sin ocultar controles esenciales. No incluir controles activos sin implementación.

### Intervenciones visuales (infraestructura en Fase 2; implementación en Fase 3)
- Overlay independiente capaz de cubrir el HUD completo; estética de señal interceptada, silueta ASCII humanoide, subtítulos y distorsiones moderadas. Admitir videos y audios entregados por compañeros sin obligar a usar la silueta.
- Los efectos ficticios nunca modifican el reloj real. Restaurar el HUD automáticamente al finalizar, cancelar o fallar. Respetar `prefers-reduced-motion`, evitar estroboscopia y ofrecer control de volumen y alternativa textual.

### Validación visual
- Revisar HUD y panel en 1920×1080 y 1280×720, además de una ventana reducida. Comprobar legibilidad, ausencia de recortes, contraste, estabilidad del reloj y presentación sin multimedia ni red. Documentar capturas si el entorno lo permite y dejar pendiente la prueba física de proyección si no está disponible.
- Fase 1 debe incluir un HUD temático terminado visualmente, no una interfaz genérica de prueba. Fases posteriores conservan la identidad visual y permiten cambiar tema sin modificar el núcleo.

## Fase 1 — MVP funcional (P0)
**Meta:** entregar una versión base utilizable aunque se cancelen las fases posteriores.

### Tareas
- [ ] F1-T01: inspeccionar repositorio y completar documentación inicial, incluyendo decisiones y alcance.
- [ ] F1-T02: implementar motor del temporizador con duración configurable (45 min por defecto provisional), iniciar, pausar, reanudar, reiniciar, sumar/restar tiempo y finalizar al llegar a cero. Validar entradas y evitar tiempos negativos. Usar un plazo absoluto (`Date.now()`), no contar ticks como fuente de verdad.
- [ ] F1-T03: definir estado serializable de partida (estado, duración inicial, tiempo restante en pausa o plazo final, revisión y sesión). Game Master es autoridad única; HUD solo presenta. Persistir estado en localStorage; recuperar al recargar sin reiniciar ni duplicar penalizaciones. Al llegar a cero, bloquear nuevas acciones de juego hasta reiniciar o iniciar otra sesión según reglas documentadas.
- [ ] F1-T04: sincronizar ventanas mediante BroadcastChannel, con solicitud/respuesta de estado inicial, revisiones para ignorar estados antiguos y recuperación desde almacenamiento. Usar mismo origen, navegador y perfil. Evitar múltiples paneles escritores; documentar que solo se admite un Game Master y advertir ante otro panel activo cuando sea posible.
- [ ] F1-T05: crear admin.html con reloj real, duración, iniciar/pausar/reanudar/reiniciar, ajustes de tiempo, estado de sesión y apertura del HUD. Confirmar reinicios durante partida. HUD sin controles administrativos visibles; permitir entrada a pantalla completa mediante gesto del usuario o F11.
- [ ] F1-T06: crear HUD legible a distancia, adaptable a proyector 16:9, con MM:SS (o HH:MM:SS si corresponde), barra de progreso, estado y alerta de tiempo crítico sin destellos intensos. Aplicar íntegramente los criterios de dirección artística y diseño correspondientes a Fase 1; sin depender de imágenes, audio ni fuentes externas.
- [ ] F1-T07: documentar ejecución local y publicación estática en GitHub Pages. Probar con dos ventanas, proyector extendido cuando el usuario pueda hacerlo y Wi-Fi desconectado en ejecución local.

### Criterios de aceptación
- El panel controla el HUD sin recargar páginas; abrir el HUD tarde muestra el tiempo correcto.
- Pausa, reanudación, reinicio, ajustes positivos/negativos y cero funcionan; no hay intervalos duplicados ni valores inválidos.
- Recargar HUD o panel recupera la sesión; el reloj no deriva por pestañas en segundo plano. El HUD puede calcular el tiempo desde el último plazo recibido aunque el panel se cierre; no permite controles nuevos hasta recuperar el panel.
- Funciona sin multimedia ni internet usando servidor local. No hay errores de consola en los flujos probados.
- El HUD y el panel cumplen los criterios visuales de Fase 1, incluida la paleta centralizada, jerarquía del reloj y adaptación a las resoluciones indicadas.
- Documentar pruebas de límites, recargas, sincronización, ejecución offline y cualquier prueba manual pendiente.

## Fase 2 — Infraestructura modular (P1)
**Meta:** preparar extensiones sin romper el MVP; no desarrollar aún todas las intervenciones narrativas.

- [ ] F2-T01: separar configuración de juego, tema y catálogo de eventos en JSON; incluir valores por defecto y validación. Tema intercambiable mediante configuración y CSS, sin cambios al motor.
- [ ] F2-T02: implementar modo clásico e inmersivo. El clásico desactiva eventos opcionales; ambos mantienen controles básicos y HUD. El seguimiento de fragmentos será configurable.
- [ ] F2-T03: crear EventManager con registro de manejadores por tipo, contrato de inicio/finalización/cancelación, identificador de ejecución, timeout y limpieza de recursos. Una intervención activa a la vez; rechazar o cancelar explícitamente antes de iniciar otra. No permitir que un evento bloquee indefinidamente el HUD.
- [ ] F2-T04: definir capa de presentación superpuesta (overlay) independiente del reloj real, con capacidad de ocultar HUD y modificar solo el tiempo mostrado. Restaurar HUD al terminar, cancelar o fallar. El tiempo real sigue avanzando por defecto; una pausa o penalización real requiere orden explícita del Game Master.
- [ ] F2-T05: definir interfaz de reproducción multimedia y gestión de errores, subtítulos y mensajes alternativos. Preparar manejadores extensibles para video, audio, message, ascii, glitch, alarm, fake_countdown y time_penalty. No mostrar botones activos de funciones aún no implementadas.
- [ ] F2-T06: ampliar panel con catálogo de eventos habilitados, estado de intervención y botón de cancelación de emergencia. Probar infraestructura con un evento de texto sencillo de demostración, sin depender de archivos externos.
- [ ] F2-T07: preparar esquema de configuración y guía para añadir recursos. Ejemplo:
```json
{
  "id": "nemesis_intervention_01",
  "name": "Intervención de NÉMESIS",
  "type": "video",
  "source": "assets/videos/intervention_01.mp4",
  "fallbackText": "Acceso no autorizado.",
  "hideHUD": true,
  "pauseTimer": false,
  "timePenalty": 0,
  "durationMs": 15000,
  "enabled": false
}
```
`timePenalty` en segundos, no negativo; aplicar una sola vez por ejecución autorizada. `durationMs` es límite de seguridad configurable. Validar tipos, rutas locales, identificadores únicos y valores. Renderizar mensajes como texto, no HTML arbitrario.

### Criterios de aceptación
- Todas las pruebas de Fase 1 siguen pasando.
- Deshabilitar o eliminar catálogo multimedia no impide iniciar una partida.
- Un evento de prueba se inicia, finaliza y cancela correctamente; un tipo desconocido o recurso ausente produce fallback o retorno al HUD.
- Una intervención no altera el reloj real salvo instrucción explícita; al recargar HUD no se reaplican efectos ni penalizaciones.
- Añadir una nueva configuración no exige editar el motor del temporizador.

## Fase 3 — Funciones inmersivas y entrega
**Meta:** incorporar las funciones discutidas según tiempo disponible y recursos autorizados. Priorizar multimedia y control manual antes de efectos avanzados.

- [ ] F3-T01 (P1): implementar video MP4/H.264 a pantalla completa y audio MP3/OGG; reproducir en HUD, con subtítulos/fallback, timeout, cancelación, control de volumen y retorno automático. Habilitar audio mediante gesto previo en HUD y comprobar políticas de autoplay. Evitar reproducción simultánea accidental.
- [ ] F3-T02 (P1): transmisiones de NÉMESIS con mensajes predefinidos o personalizados, silueta ASCII animada, voz entregada por compañeros o texto alternativo. Voz sintética del navegador opcional, nunca dependencia. Permitir registrar clips entregados mediante JSON sin tocar el core.
- [ ] F3-T03 (P2): Clock Corruption (números corruptos), False Countdown (descenso acelerado ficticio), Signal Lost (pérdida simulada de señal), System Lockdown (bloqueo visual temporal) e Intruder Detected (alarma visual/sonora). Separar representación del tiempo real. Evitar estroboscopia y volumen excesivo; permitir reducir movimiento y silenciar.
- [ ] F3-T04 (P1): System Override / penalización real de tiempo, configurable y confirmada por el Game Master. Registrar acción una sola vez; mantener reloj real visible en admin. No confundir con penalización ficticia.
- [ ] F3-T05 (P2): progreso de fragmentos configurable (7 por defecto provisional), actualización manual desde admin, reacción opcional Fragment Detected. No asumir victoria automática al completar fragmentos: condición a confirmar con equipo.
- [ ] F3-T06 (P2): secuencias de victoria (System Shutdown) y derrota (System Failure), con activación manual y derrota por tiempo agotado si así se configura. Cancelar eventos activos al finalizar; evitar que el final quede oculto por una intervención.
- [ ] F3-T07 (P1): comprobar disponibilidad de recursos antes de sesión, cargar multimedia bajo demanda o preparar previamente; mostrar fallos sin bloquear. Objetivos orientativos: base <2 MB, audio <500 KB por clip, video <10 MB por clip, multimedia total <100 MB. Medir tamaños reales cuando existan archivos.
- [ ] F3-T08 (P2): Service Worker opcional para caché offline y preparación de sesión, solo si queda tiempo; gestionar versiones, fallos de caché y actualización sin afectar partidas activas. No depender de caché como garantía. Servidor local con todos los archivos es el método recomendado para el semestral.
- [ ] F3-T09 (P0): regresión completa, instrucciones de operación, checklist previo a presentación, documentación de integración de clips y preparación para GitHub Pages. No publicar sin autorización.

### Criterios de aceptación
- El modo clásico funciona igual que el MVP, incluso si todos los archivos multimedia faltan.
- Cada evento implementado puede iniciarse y cancelarse manualmente; vuelve al HUD al terminar o fallar. El reloj real permanece correcto durante efectos ficticios y multimedia.
- Probar video/audio válidos, ausentes y reproducción rechazada; verificar limpieza, final de tiempo durante intervención, recarga y reinicio.
- Probar ejecución local sin red y rutas relativas en alojamiento bajo subdirectorio. Registrar pruebas reales y pendientes (proyector, sonido, navegador y recursos finales).

## Decisiones y límites
- Activación manual por defecto. Automatizaciones narrativas por tiempo o progreso quedan fuera del alcance inicial salvo aprobación.
- No se requiere IA real ni sincronización entre dispositivos distintos. BroadcastChannel no cruza dispositivos, perfiles u orígenes. El panel no es una interfaz autenticada; no almacenar secretos ni pistas confidenciales en una publicación pública.
- La temática, duración, reglas, penalizaciones y recursos finales deben confirmarse con el equipo; los valores provisionales son configurables.
- No retrasar entrega base por funciones P2 ni por clips pendientes. Si un requisito es ambiguo y bloquea trabajo, preguntar; de otro modo usar una opción reversible y documentarla.

## Primer encargo
Comenzar únicamente por Fase 1. Inspeccionar el repositorio, actualizar el plan y ejecutar las tareas de esa fase. Al finalizar, informar resultados y esperar aprobación para Fase 2.
