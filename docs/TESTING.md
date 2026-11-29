# Pruebas de Fase 1

## Ejecutadas

### Automatizadas

Ejecutar:

```powershell
npm test
npm run check
```

Resultados:

- 6 pruebas unitarias del temporizador y estado superaron.
- Los módulos principales superaron `node --check`.
- Se verificaron duración válida, límites, formato, plazo absoluto, pausa/reanudación, cero y revisiones.

### Servidor local

Ejecutar `python -m http.server 8000` y comprobar:

- `http://localhost:8000/index.html`: HTTP 200.
- `http://localhost:8000/admin.html`: HTTP 200.
- El controlador JavaScript del HUD fue servido como `application/javascript`.

## Pendientes manuales

Debe completarse con el navegador objetivo:

- Dos ventanas, una administradora y una HUD: iniciar, pausar, reanudar, ajustar, reiniciar y llegar a cero.
- Abrir el HUD tarde y comprobar que recibe la cuenta correcta.
- Recargar HUD y Game Master sin reiniciar ni duplicar efectos.
- Cerrar el Game Master y comprobar que el HUD sigue calculando desde el plazo recibido.
- Probar dos pestañas Game Master y verificar que la segunda queda en modo lectura.
- Probar fondo, pérdida momentánea de foco y desvío del reloj.
- Probar pantalla completa y proyección 16:9 real.
- Desconectar Wi-Fi y mantener la aplicación con servidor local.
- Confirmar ausencia de errores de consola en Chrome/Edge del equipo.

## Pendientes manuales de Fase 2

- Seleccionar modo clásico y comprobar que `Iniciar evento` permanece deshabilitado.
- Seleccionar modo inmersivo y comprobar que aparece `Mensaje de demostración` en el catálogo.
- Iniciar el evento con el HUD abierto y comprobar el overlay sobre el HUD.
- Confirmar que el reloj real continúa avanzando durante el overlay.
- Esperar el timeout de 8 segundos y comprobar que el HUD vuelve a su estado normal.
- Iniciar el evento y usar `Finalizar`; comprobar que el HUD restaura su contenido.
- Iniciar el evento y usar `Cancelar emergencia`; comprobar que el HUD restaura su contenido.
- Comprobar que no puede iniciarse un segundo evento mientras hay uno activo.
- Recargar el HUD durante un evento y comprobar que no reaparece una intervención persistida.
- Eliminar o deshabilitar todos los eventos y comprobar que la partida sigue iniciándose.
- Incluir un tipo desconocido o quitar el catálogo: comprobar que no afecta al temporizador.
- Revisar el panel y el HUD en 1920×1080, 1280×720 y una ventana reducida.
- Verificar ejecución local sin Internet y rutas relativas bajo un servidor HTTP.

## Pendientes manuales de Fase 3

- Cargar, reemplazar, eliminar y conservar un recurso en IndexedDB.
- Comprobar que el sistema sigue operativo si IndexedDB no está disponible.
- Habilitar audio y vídeo mediante gestos manuales.
- Reproducir, pausar, detener, silenciar y poner en bucle el audio ambiental.
- Comprobar volúmenes independientes y restauración del ambiental tras voz o vídeo.
- Añadir y eliminar espacios de vídeo, voz y efectos; reproducir recursos individuales y aleatorios.
- Cancelar un vídeo activo y comprobar restauración del HUD.
- Cambiar el total de fragmentos, sumar/restar fragmentos y recargar la interfaz.
- Reiniciar la partida y comprobar que el progreso vuelve a cero.
- Activar glitch, interferencia, pérdida de señal y emergencia; cancelar cada efecto.
- Activar una cuenta falsa y comprobar que el panel conserva el tiempo real.
- Activar victoria o derrota con y sin recurso multimedia opcional.
- Usar los controles de emergencia y confirmar que no alteran tiempo ni fragmentos.
