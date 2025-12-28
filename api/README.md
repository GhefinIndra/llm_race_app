# LLM Race API

Backend FastAPI untuk menjalankan race dan evaluasi LLM. Menyediakan endpoint untuk registrasi LLM, menjalankan race, evaluasi, dan menyimpan konfigurasi.

## Requirements

- Python 3.8+

## Menjalankan Lokal

```bash
cd api
python -m venv .venv
# Windows
.\.venv\Scripts\activate
# macOS/Linux
# source .venv/bin/activate

pip install -U pip
pip install fastapi uvicorn httpx pydantic aioboto3
python main.py
```

API berjalan di `http://localhost:8000` dan dokumentasi di `http://localhost:8000/docs`.

## Catatan

- Data race dan evaluasi disimpan in-memory selama proses berjalan.
- Konfigurasi disimpan ke folder `api/configurations`.
- API key dikirim dari UI lewat header, jangan commit file berisi kredensial.
