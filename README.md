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
