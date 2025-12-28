# LLM Race UI

Frontend React + Vite untuk mengelola LLM, menjalankan race dan evaluasi, melihat analytics, serta membuat ringkasan hasil.

## Requirements

- Node.js 18+

## Menjalankan Lokal

```bash
cd ui
npm install
npm run dev
```

UI berjalan di `http://localhost:5173`.

## Konfigurasi API

Set `VITE_API_URL` jika backend tidak berjalan di `http://localhost:8000`.

Contoh:

```bash
# ui/.env.local
VITE_API_URL=http://localhost:8000
```

## Build

```bash
npm run build
npm run preview
```
