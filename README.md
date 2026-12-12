# ATELIER 3D

Web de impresión 3D con un visor interactivo y un vídeo en Cuadros, una galería de trabajos y enlaces de contacto por WhatsApp.

## Añadir el cuadro, el vídeo y la foto

Guarda los archivos con estos nombres:

- `public/cuadros/cuadro.stl` para el modelo 3D. El visor abre de frente los cuadros exportados en el plano XZ, con el relieve hacia −Y y la parte superior hacia +Z, como en el STL actual.
- `public/cuadros/cuadro.mp4` para el vídeo. MP4 con vídeo H.264 ofrece compatibilidad amplia con navegadores.
- `public/cuadros/foto.jpg` para la miniatura de «La foto». Publica solo una copia reducida, de hasta 240 píxeles por lado, sin metadatos. Guarda la foto original fuera de la carpeta `public`.

Puedes sustituir los archivos con los mismos nombres sin editar el código. Si sirves la carpeta `dist` con Docker, vuelve a generar la compilación tras cambiar los archivos.

Añade una imagen a `src/ejemplos/` para incorporarla automáticamente al carrusel. Los formatos compatibles son PNG, JPG, JPEG, WEBP y AVIF.

El número de WhatsApp se configura en la constante `whatsappNumber` de `src/main.js`.

## Ejecución local y en Docker

Requisitos: Node.js 20.19+ o 22.12+ y npm.

```bash
npm install
npm run dev
```

Para generar los archivos estáticos que servirá el contenedor:

```bash
npm run build
```

El servidor de desarrollo escucha en todas las interfaces (`0.0.0.0`). Puedes abrirlo desde un móvil conectado a la misma red usando la IP del equipo y el puerto del servidor. Vite sirve los recursos desde la raíz para mantener la ruta del enlace QR.
