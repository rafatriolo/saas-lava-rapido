# Sistema de Agendamento Lava-Rápido

Base inicial com:

- Frontend em React + Vite
- Backend em Flask API
- Banco de dados MySQL

## Estrutura

- `frontend/`: dashboard moderno para operação
- `backend/`: API Flask e modelos MySQL

## Frontend

```bash
cd frontend
npm install
npm run dev
```

## Backend

```bash
cd backend
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
copy .env.example .env
python run.py
```

## MySQL

Crie o banco antes de subir a API:

```sql
CREATE DATABASE lava_rapido CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

O backend usa MySQL como base única e aplica as migrations automaticamente na inicialização com `flask db upgrade`.

Se quiser rodar o comando manualmente:

```bash
cd backend
python -m flask --app run db upgrade
```

## Próximo passo recomendado

Ligar o frontend nos endpoints `/api/dashboard`, `/api/bookings` e `/api/services`, e depois adicionar autenticação e fluxo real de agendamento.
