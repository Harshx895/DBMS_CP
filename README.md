# Warehouse Management System (WMS)

A full-stack Warehouse Management System built with **Flask** (Python) + **React** (Vite) + **MySQL**.

---

## How This Works

This project uses a **host + client** setup:
- **Harsh's machine** runs the Flask backend + MySQL database
- **Teammate's machine** only runs the React frontend
- Both must be on the **same WiFi network**

---

## Project Structure

```
├── app.py                  # Flask backend (REST API)
├── schema.sql              # Database schema
├── insert_dummy_data.py    # Seeds the DB with sample data
├── requirements.txt        # Python dependencies
├── frontend/               # React + Vite frontend
└── README.md
```

---

## For Harsh (Host Machine)

### Prerequisites
- Python 3.9+
- MySQL 8.0+
- Node.js 18+

### Step 1 — Set up the database

Open MySQL and run:
```bash
mysql -u root -p < schema.sql
python insert_dummy_data.py
```

### Step 2 — Create your `.env` file

Create a file called `.env` in the project root:
```env
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=wms_db
DB_PORT=3306
```

### Step 3 — Set up Python environment

```bash
python -m venv .venv
.venv\Scripts\activate
pip install -r requirements.txt
```

### Step 4 — Run the backend

```bash
python app.py
```

Keep this running whenever your teammate wants to use the app.

### Step 5 — Allow port 5000 through Windows Firewall

Run PowerShell as Administrator:
```
netsh advfirewall firewall add rule name="Flask 5000" dir=in action=allow protocol=TCP localport=5000
```

### Step 6 — Find your local IP

```
ipconfig
```
Look for **IPv4 Address** under your WiFi adapter (e.g. `192.168.1.10`). Share this with your teammate.

---

## For Teammate (Client Machine)

> You only need Node.js installed. No Python, no MySQL.

### Step 1 — Clone the repo

```bash
git clone https://github.com/Harshx895/DBMS_CP.git
cd DBMS_CP
```

### Step 2 — Create the frontend environment file

Inside the `frontend` folder, create a file called `.env` (no extension, just `.env`):
```env
VITE_API_URL=http://<HARSH_IP>:5000/api
```
Replace `<HARSH_IP>` with the IP address Harsh shares with you (e.g. `192.168.1.10`).

### Step 3 — Install and run the frontend

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173` in your browser.

### Important
- Harsh's machine must be **on** and running `python app.py`
- Both of you must be on the **same WiFi network**
- If the IP changes, update `frontend/.env` with the new IP

---

## Default Login

After the database is seeded, log in with any employee email and password `password123`.

---

## Tech Stack

| Layer    | Technology              |
|----------|-------------------------|
| Frontend | React 18, Vite, Tailwind CSS |
| Backend  | Flask, Python           |
| Database | MySQL 8                 |
