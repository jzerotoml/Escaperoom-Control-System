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
