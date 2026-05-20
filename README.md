# RailBus Booking System

A full-stack Bus and Train Seat Booking System with interactive visual seat maps, 5-minute seat locking, JWT authentication, PDF tickets, and an admin dashboard.

## Tech Stack

- **Frontend:** React.js, React Router, Axios, Tailwind CSS, Chart.js, jsPDF
- **Backend:** Node.js, Express.js
- **Database:** MySQL
- **Auth:** JWT (stored in localStorage)

## Prerequisites

- Node.js 18+
- MySQL 8+

## Setup Instructions

### 1. Database

Create the database and tables:

```bash
mysql -u root -p < backend/database/schema.sql
```

Or run the seed script (creates DB + tables + sample data):

```bash
cd backend
npm install
# Update .env with your MySQL credentials
node seeds/seedData.js
```

### 2. Backend

```bash
cd backend
cp .env.example .env   # or edit .env directly
npm install
npm start
```

Server runs at **http://localhost:5000**

### 3. Frontend

```bash
cd frontend
npm install
npm run dev
```

App runs at **http://localhost:3000**

## Environment Variables (backend/.env)

```
PORT=5000
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=yourpassword
DB_NAME=railbus_booking
JWT_SECRET=your_jwt_secret_key
SEAT_LOCK_MINUTES=5
```

## Seed Data

```bash
cd backend
node seeds/seedData.js
```

### Login Credentials

| Role  | Email              | Password   |
|-------|--------------------|------------|
| Admin | admin@railbus.com  | Admin@123  |
| User  | user@railbus.com   | User@123   |

## Feature Walkthrough

### User Flow

1. **Home** — Search by Bus/Train, source, destination, and date. Click popular route cards for quick search.
2. **Search Results** — Filter by time, vehicle type, price; sort by price or departure.
3. **Seat Selection** — Interactive seat map (bus 2+aisle+2 layout or train coach/compartment layout). Seats lock for 5 minutes with countdown timer. Select up to 6 seats, enter passenger details, confirm booking.
4. **Booking Confirmation** — View PNR, summary, download PDF ticket.
5. **My Bookings** — View history, cancel (>24h before departure), download tickets.

### Admin Flow

1. **Dashboard** — Stats, charts (bookings, revenue, vehicle type split), recent bookings.
2. **Vehicles** — Add/edit/delete buses and trains with auto-generated seats.
3. **Routes** — Manage routes and intermediate stops.
4. **Schedules** — Assign vehicles to routes with pricing; recurring days support.
5. **Bookings** — View all bookings, filter, cancel, export CSV.

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | /api/auth/register | Register user |
| POST | /api/auth/login | Login |
| GET | /api/search | Search schedules |
| GET | /api/search/cities | City suggestions |
| GET | /api/seats/:scheduleId | Seat map with status |
| POST | /api/seats/lock | Lock seats |
| DELETE | /api/seats/lock/:scheduleId | Release locks |
| POST | /api/bookings | Confirm booking |
| GET | /api/bookings/my | User bookings |
| GET | /api/admin/dashboard/stats | Admin analytics |

## Seat Lock Mechanism

- Clicking a seat calls `POST /api/seats/lock` immediately
- Locks expire after 5 minutes (`SEAT_LOCK_MINUTES`)
- `node-cron` runs every minute to clean expired locks
- On booking confirm, locks convert to confirmed `booking_passengers`
- On cancel, seats become available again (cancelled bookings excluded from booked count)

## Project Structure

```
railbus-booking/
├── backend/          # Express API
├── frontend/         # React app
└── README.md
```

## License

MIT
