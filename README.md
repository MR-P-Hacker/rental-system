# House Rental and Tenant Management System

A full-stack web application for managing rental properties, tenants, payments, and maintenance requests.

## Tech Stack

- **Frontend**: React 18 + Vite + React Router
- **Backend**: Node.js + Express.js
- **Database**: PostgreSQL

## Features

- User authentication with JWT (admin, landlord, tenant roles)
- Property listings & management (CRUD)
- Tenant management with lease tracking
- Rent payment tracking and status management
- Maintenance request submission and tracking
- Role-based access control
- Dashboard with statistics and quick actions
- Responsive UI

## Project Structure

```
rental-system/
├── backend/
│   ├── src/
│   │   ├── config/       # Database config and migrations
│   │   ├── controllers/  # Request handlers
│   │   ├── middleware/   # Auth, authorization, error handling
│   │   ├── models/       # Database query models
│   │   ├── routes/       # API route definitions
│   │   └── server.js     # Express app entry point
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── components/   # Reusable UI components
│   │   ├── contexts/     # React context (Auth)
│   │   ├── pages/        # Page components
│   │   ├── services/     # API service
│   │   ├── styles/       # Global CSS
│   │   └── App.jsx       # Main app with routing
│   ├── index.html
│   └── package.json
└── README.md
```

## Prerequisites

- Node.js 18+ installed
- PostgreSQL database running

## Setup Instructions

### 1. Database Setup

Create a PostgreSQL database:

```sql
CREATE DATABASE rental_management;
```

### 2. Backend Setup

```bash
cd backend
npm install
cp .env.example .env
```

Edit `.env` with your database credentials:

```env
PORT=5000
DB_HOST=localhost
DB_PORT=5432
DB_NAME=rental_management
DB_USER=postgres
DB_PASSWORD=your_password
JWT_SECRET=your-secret-key
JWT_EXPIRES_IN=7d
```

Run database migrations and seed data:

```bash
npm run db:migrate
npm run db:seed
```

Start the backend server:

```bash
npm run dev
```

### 3. Frontend Setup

```bash
cd frontend
npm install
npm run dev
```

The frontend will be available at `http://localhost:3000`

## Demo Accounts

After running the seed script, you can log in with:

| Role     | Email                         | Password     |
|----------|-------------------------------|--------------|
| Admin    | admin@rentalsystem.com        | password123  |
| Landlord | landlord@rentalsystem.com     | password123  |
| Tenant   | tenant@rentalsystem.com       | password123  |

## API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - Login
- `GET /api/auth/profile` - Get current user profile
- `PUT /api/auth/profile` - Update profile
- `PUT /api/auth/change-password` - Change password

### Properties
- `GET /api/properties` - List properties (filtered by role)
- `GET /api/properties/:id` - Get property details
- `POST /api/properties` - Create property (admin/landlord)
- `PUT /api/properties/:id` - Update property (admin/landlord)
- `DELETE /api/properties/:id` - Delete property (admin/landlord)
- `GET /api/properties/stats` - Get property statistics

### Tenants
- `GET /api/tenants` - List tenants (admin/landlord)
- `GET /api/tenants/:id` - Get tenant details
- `POST /api/tenants` - Create tenant (admin/landlord)
- `PUT /api/tenants/:id` - Update tenant (admin/landlord)
- `DELETE /api/tenants/:id` - Delete tenant (admin/landlord)

### Payments
- `GET /api/payments` - List payments
- `GET /api/payments/:id` - Get payment details
- `POST /api/payments` - Create payment record
- `PUT /api/payments/:id` - Update payment
- `DELETE /api/payments/:id` - Delete payment

### Maintenance
- `GET /api/maintenance` - List maintenance requests
- `GET /api/maintenance/:id` - Get request details
- `POST /api/maintenance` - Submit new request
- `PUT /api/maintenance/:id` - Update request
- `DELETE /api/maintenance/:id` - Delete request

## Role Permissions

| Feature          | Admin | Landlord | Tenant |
|------------------|-------|----------|--------|
| View Dashboard   | Yes   | Yes      | Yes    |
| Manage Properties| Yes   | Yes (own)| View   |
| Manage Tenants   | Yes   | Yes      | No     |
| View Payments    | Yes   | Yes      | Own    |
| Create Payments  | Yes   | Yes      | No     |
| Submit Maint.    | Yes   | Yes      | Yes    |
| Manage Maint.    | Yes   | Yes      | Own    |
