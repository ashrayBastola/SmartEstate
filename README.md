# SmartEstate – Clean Starter Setup

A minimal starter project for the SmartEstate mobile application.

- **Frontend:** React Native + Expo + JavaScript
- **Backend:** Python + Django + Django REST Framework
- **Database:** PostgreSQL

This archive contains setup files only. It does not include the old project's screens, dashboards, business logic, API features, or database models.

## Project structure

```text
SmartEstate/
├── frontend/
│   ├── App.js
│   ├── app.json
│   ├── package.json
│   ├── .env.example
│   └── src/
│       ├── assets/
│       ├── components/
│       ├── constants/
│       ├── navigation/
│       └── services/
│           └── api.js
├── backend/
│   ├── manage.py
│   ├── requirements.txt
│   ├── .env.example
│   ├── config/
│   └── core/
├── .gitignore
└── README.md
```

## Requirements

Install these before starting:

- Node.js LTS and npm
- Python 3.11 or newer
- PostgreSQL
- Expo Go on your phone (optional, for physical-device testing)

## 1. Set up PostgreSQL

Create a PostgreSQL database and user. Example using `psql`:

```sql
CREATE DATABASE smartestate;
CREATE USER smartestate_user WITH PASSWORD 'change_this_password';
GRANT ALL PRIVILEGES ON DATABASE smartestate TO smartestate_user;
```

If your PostgreSQL version requires it, connect to the `smartestate` database and grant schema permissions:

```sql
\c smartestate
GRANT ALL ON SCHEMA public TO smartestate_user;
```

## 2. Set up the backend

Open a terminal in the project root:

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
```

On Windows PowerShell, activate with:

```powershell
.venv\Scripts\Activate.ps1
```

Install backend dependencies:

```bash
pip install -r requirements.txt
```

Create your local environment file:

```bash
cp .env.example .env
```

On Windows, you can copy `.env.example` to `.env` manually. Edit `.env` and enter your PostgreSQL credentials.

Run database migrations and start Django:

```bash
python manage.py migrate
python manage.py runserver
```

Health check:

```text
http://127.0.0.1:8000/api/health/
```

Expected response:

```json
{"status": "ok", "message": "SmartEstate backend is running"}
```

## 3. Set up the frontend

Open a **second terminal** in the project root:

```bash
cd frontend
npm install
```

Install Expo-compatible native package versions:

```bash
npx expo install react-native-screens react-native-safe-area-context react-native-svg
```

Create the local environment file:

```bash
cp .env.example .env
```

Set `EXPO_PUBLIC_API_URL` to the backend address.

- Android emulator: `http://10.0.2.2:8000/api`
- iOS simulator: `http://127.0.0.1:8000/api`
- Physical phone: use your computer's LAN IP, for example `http://192.168.1.10:8000/api`

For a physical phone, keep the phone and computer on the same Wi-Fi network and allow the backend port through your firewall.

Start Expo:

```bash
npx expo start
```

Scan the QR code with Expo Go, or choose an emulator from the Expo terminal.

## 4. Run both parts

Keep two terminals open:

**Terminal 1 – Backend**

```bash
cd backend
source .venv/bin/activate
python manage.py runserver 0.0.0.0:8000
```

**Terminal 2 – Frontend**

```bash
cd frontend
npx expo start
```

## Notes

- Frontend and backend run independently.
- The frontend API helper is in `frontend/src/services/api.js`.
- The backend health endpoint is the only API endpoint included.
- No user authentication, property models, listings, dashboards, AI features, or other marketplace functionality has been created.
- Never place Django secrets, database passwords, or private API keys in frontend environment variables.
