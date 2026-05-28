# Backend - Lead Management System

Flask-based REST API for lead management with JWT authentication.

## Features

- User registration and login with bcrypt password hashing
- JWT token authentication
- CRUD operations for leads
- Filter leads by date range
- Export leads to Excel

## Setup

1. **Install dependencies:**
   ```bash
   pip install -r requirements.txt
   ```

2. **Configure environment variables:**
   - Copy `.env.example` to `.env`
   - The default configuration uses SQLite, which stores the database locally as `leads.db`.

3. **Set up the database:**
   - The SQLite database is automatically created and initialized with the schema on application startup. No manual database setup or commands are required.

4. **Run the application:**
   ```bash
   python app.py
   ```

## API Endpoints

### Authentication

- `POST /register` - Register a new user
  - Body: `{"username": "string", "password": "string"}`

- `POST /login` - Login and get JWT token
  - Body: `{"username": "string", "password": "string"}`
  - Returns: `{"token": "jwt_token"}`

### Leads (Requires JWT token in Authorization header)

- `GET /leads` - Get all leads
- `POST /leads` - Add a new lead
  - Body: `{"name": "string", "phone": "string", "source": "string", "notes": "string"}`

- `GET /filter-leads?start=YYYY-MM-DD&end=YYYY-MM-DD` - Filter leads by date range

- `GET /export-excel` - Export all leads to Excel file

## Authentication

Protected endpoints require the JWT token in the Authorization header:
```
Authorization: Bearer <your_jwt_token>
```
