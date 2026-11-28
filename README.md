# Nibuland

## Abrir en Code Composer Studio 12.7

1. Descomprime el ZIP.
2. En CCS, ve a **File → Import → General → Existing Projects into Workspace**.
3. En **Select root directory**, selecciona la carpeta `Nibuland-POO` y pulsa **Finish**.

## Jugar

Abre `index.html` en Chrome o Edge. El navegador guarda el progreso localmente. Conserva las carpetas `assets`, `css` y `js` junto a `index.html`.

## Paquetes del código

| Carpeta | Clases y responsabilidad |
| --- | --- |
| `js/modelo` | `Nibu` mantiene las estadísticas del personaje. `Partida` gestiona el inventario, los eventos y el guardado. `datos.js` contiene los catálogos del juego. |
| `js/vista` | `InterfazNibuland` construye las pantallas y los controles. |
| `js/vista/graficos` | `ArteNibuland` carga y dibuja los recursos. `LienzoPixel` ofrece las operaciones básicas de dibujo. |
| `js/controlador` | `JuegoNibuland` conecta las acciones de la interfaz con la partida. |

`js/inicio.js` crea el objeto `JuegoNibuland` y arranca la aplicación. `index.html` carga los archivos en orden para permitir que el juego abra directamente desde la carpeta.

Los sprites del personaje y los objetos se tomaron de los archivos vinculados a `NIBULAND.ai` cuando se pudo identificar su variante. Los demás recursos se conservan del proyecto basado en [Figma](https://www.figma.com/design/fYJg4AnBkT6vdibUCksnuJ/Nibuland). Pixelify Sans se distribuye con la licencia incluida en `assets/PixelifySans-OFL.txt`.
