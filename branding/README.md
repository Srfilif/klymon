# Klymon: guía de marca

Marca elegida: K redondeada sobre un cubo isométrico translúcido, con dos destellos. Dos productos, dos iconos:

- **Klymon Launcher**: fondo degradado violeta a cian, K y destellos blancos.
- **Klymon Client**: fondo índigo oscuro, K con degradado y destellos ámbar.

## Colores

| Nombre | Hex | Uso |
|---|---|---|
| Violeta | `#7C5CFF` | Color principal, inicio del degradado |
| Cian | `#2FC4FF` | Fin del degradado, acentos del Launcher |
| Ámbar | `#FFB84D` | Acento del Client, avisos de novedad |
| Tinta | `#100E24` | Fondo oscuro principal |
| Índigo | `#1B1740` | Superficies oscuras, fondo del icono Client |
| Bruma | `#F5F4FA` | Fondo claro |
| Texto | `#17152B` | Texto sobre fondo claro |

Degradado de marca: `linear-gradient(135deg, #7C5CFF, #2FC4FF)`. Tokens listos en `tokens/brand.css` y `tokens/brand.json`.

## Tipografía

- Display y logotipo: **Space Grotesk** (700 para el logo, 500 para lemas).
- Interfaz y texto: **Inter**.

El wordmark de `logo/` ya viene convertido a trazos: no necesita la fuente instalada.

## Uso del logo

- Espacio libre mínimo alrededor: el alto de la K (la barra vertical del icono).
- Tamaño mínimo: icono 16 px, lockup horizontal 120 px de ancho.
- Por debajo de 48 px usa `*-icon-simple.svg` o los PNG de 16 a 32 px (ya van sin cubo ni destellos).
- Sobre fondo oscuro usa los archivos `on-dark`; sobre claro, `on-light`.
- No estires, no cambies el degradado, no pongas el icono sobre fotos sin una capa oscura.

## Qué hay en cada carpeta

| Carpeta | Contenido |
|---|---|
| `icons/launcher`, `icons/client` | SVG, PNG de 16 a 1024, `.ico`, versión simple, cuadrada y maskable |
| `icons/favicon.svg` | Favicon para las webs |
| `logo/glyph` | K con destellos sin fondo: color, blanco y negro |
| `logo/wordmark` | "klymon" en trazos, para fondo oscuro y claro |
| `logo/lockup` | Icono + wordmark, horizontal y vertical, con etiqueta Launcher o Client |
| `banners` | GitHub, Open Graph, Twitter/X, Discord, YouTube, README, héroes del Launcher y del Client, splash |
| `app` | `icon.ico`, `icon.png`, `client-icon.*`, imágenes del instalador NSIS (BMP) |
| `tokens` | Colores y fuentes en CSS y JSON |

## Aplicar el icono a la app

`apps/desktop/electron-builder.yml` usa `build/icon.ico` y `build/icon.png`. Para cambiarlos:

```
cp branding/app/icon.ico build/icon.ico
cp branding/app/icon.png build/icon.png
```

Las imágenes del instalador (`app/installer-sidebar.bmp` de 164x314 y `app/installer-header.bmp` de 150x57) se enlazan en la sección `nsis` con `installerSidebar` y `installerHeader`.
