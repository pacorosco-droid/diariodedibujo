# Procreate Web — Diario Creativo en Apuros

Estudio de pintura digital en el navegador (estilo Procreate): lienzo con capas, pinceles personalizables (carboncillo, tiza, aerógrafo, splatter, triple trazo…), herramienta de mezcla (smudge), cuentagotas, transformación, ajustes de imagen y exportación.

Hecho con React 19 + TypeScript + Vite + Tailwind CSS.

## Requisitos

- Node.js 18 o superior

## Poner en marcha en local

```bash
npm install
npm run dev
```

Se abrirá en `http://localhost:3000`.

## Build de producción

```bash
npm run build
npm run preview   # para previsualizar el build ya compilado
```

El resultado se genera en la carpeta `dist/`.

## Variables de entorno

El archivo `.env.example` incluye `GEMINI_API_KEY` y `APP_URL`, heredados de la plantilla de AI Studio. Ahora mismo **no se usan** en el código de esta app (no hay ninguna llamada a la API de Gemini), así que no hace falta configurarlas para que funcione. Si en el futuro se añade alguna función con IA, se documentará aquí.

## Subir a GitHub

Desde la carpeta del proyecto:

```bash
git init
git add .
git commit -m "Primer commit"
git branch -M main
git remote add origin https://github.com/TU_USUARIO/NOMBRE_DEL_REPO.git
git push -u origin main
```

(Crea antes el repositorio vacío en GitHub, sin README ni .gitignore, para evitar conflictos al primer push.)

## Estructura

```
src/
  components/   Interfaz (Sidebar, TopBar, LayerManager, BrushLibrary, ColorPicker, etc.)
  utils/        Exportadores
  App.tsx       Estado global y lógica de la app
  types.ts      Tipos compartidos
```
