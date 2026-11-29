# EscapeRoom Control System

Sistema web modular y offline para controlar un Escape Room presencial. La Fase 1 entrega el temporizador base y un panel independiente de Game Master.

## Requisitos

- Navegador moderno con JavaScript y `BroadcastChannel`.
- Python 3 para la ejecución local recomendada.
- No requiere compilación, frameworks, backend ni conexión a Internet.

## Ejecutar localmente

Desde la raíz del repositorio:

```powershell
python -m http.server 8000
```

Abrir `http://localhost:8000/admin.html` para el Game Master y `http://localhost:8000/index.html` para el HUD.

## Controles

### Game Master

- **Iniciar:** empieza una nueva cuenta atrás con la duración configurada.
- **Pausar:** conserva el tiempo restante.
- **Reanudar:** crea un nuevo plazo absoluto basado en el tiempo restante.
- **Reiniciar:** pide confirmación durante una partida activa y crea una nueva sesión.
- **Ajustes:** suman o restan 10 segundos o 1 minuto.
- **Abrir HUD:** abre el proyector/HUD en otra pestaña o ventana.

El panel administrativo no es una interfaz autenticada. Solo debe haber un Game Master activo. Una segunda pestaña administradora recibe una advertencia y queda en modo lectura.

### HUD

El HUD no tiene controles de partida. El botón inferior permite entrar a pantalla completa mediante gesto del usuario.

## Publicación estática

La aplicación puede publicarse en GitHub Pages conservando toda la estructura relativa del proyecto. La publicación debe hacerse solo después de autorización explícita. Configurar Pages para servir desde la rama y carpeta elegidas; no publicar secretos ni pistas sensibles.

Para ejecutar bajo un subdirectorio, abrir las páginas y recursos mediante rutas relativas: por ejemplo, `./js/controllers/adminController.js`.

## Sincronización y persistencia

- El estado se guarda en `localStorage` con el mismo origen y perfil.
- `BroadcastChannel` sincroniza pestañas en tiempo real.
- Una ventana HUD abierta tarde solicita el estado al Game Master.
- El reloj usa un plazo absoluto (`endAt`) y no depende de intervalos del navegador.
- El HUD conserva su última lectura y puede calcular la cuenta regresiva si el panel se cierra.
- Recargar conserva el estado y la revisión; no duplica penalizaciones ni reinicia una partida.

## Tema provisional

El proyecto utiliza valores provisionales de Proyecto NÉMESIS: negro, rojo y gris, con 45 minutos y siete fragmentos configurables. La temática no está acoplada al motor.

## Intervenciones visuales — Fase 2

El panel incluye el catálogo configurado en `config/events.json` y dos modos:

- **Clásico:** desactiva eventos opcionales y conserva solo los controles básicos.
- **Inmersivo:** permite iniciar eventos habilitados desde el catálogo.

La infraestructura actual incluye un evento demostrativo de tipo `message`. Se inicia desde el panel, permanece activo durante `durationMs` y puede finalizarse o cancelarse manualmente. El contenido se muestra temporalmente sobre el HUD sin modificar el reloj real.

Los recursos multimedia no son obligatorios. Los tipos `video`, `audio`, `ascii`, `glitch`, `alarm`, `fake_countdown` y `time_penalty` están preparados como contratos reservados, pero no tienen reproducción activa en esta fase.

### Añadir un evento de texto

1. Añadir una entrada a `config/events.json`.
2. Usar `"type": "message"`.
3. Definir `id`, `name`, `message`, `fallbackText`, `durationMs`, `enabled`, `hideHUD`, `pauseTimer` y `timePenalty`.
4. Usar `pauseTimer: false` y `timePenalty: 0` mientras se utilice la infraestructura de Fase 2.
5. Mantener rutas locales relativas si se añade `source` más adelante.

Los mensajes se renderizan como texto. No se interpreta HTML.

## Multimedia de Fase 3

Desde el panel administrativo pueden cargarse pistas ambientales, vídeos, voces, efectos sonoros y recursos opcionales de victoria o derrota. Los archivos se conservan en IndexedDB del navegador; no se transmiten a servidores.

1. Abrir `admin.html`.
2. Pulsar **Habilitar audio** o **Habilitar vídeo** para autorizar reproducciones manualmente.
3. Usar **Cargar/Reemplazar** dentro de cada biblioteca.
4. Asignar un nombre descriptivo antes o después de cargar el archivo.
5. Los vídeos se reproducen sobre el HUD; voces y efectos se reproducen en el panel administrativo.
6. Los controles de emergencia pueden cancelar vídeo, efectos, cuenta falsa y reproducciones.

Los recursos comienzan vacíos. IndexedDB puede limpiarse desde el botón de eliminación total o mediante las herramientas del navegador.
