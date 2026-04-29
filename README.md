# Food Cart Backend Setup

This project now includes a backend API to handle user authentication, menu management, and order processing.

## Prerequisites

- Node.js installed
- MySQL server running

## MySQL Setup

1. Install MySQL if not already installed
2. Start MySQL service
3. Create a database:
   ```sql
   CREATE DATABASE food_cart;
   ```
4. Update the database credentials in `server.js` if needed (currently uses root with no password)

## Setup

1. Install dependencies:
   ```bash
   npm install
   ```

2. Start the server:
   ```bash
   npm start
   ```

The server will run on http://localhost:3000

## API Endpoints

- `POST /api/register` - Register a new user
- `POST /api/login` - Login user
- `GET /api/menu` - Get menu items
- `POST /api/orders` - Create order (requires auth)
- `GET /api/orders/:userId` - Get user orders (requires auth)

## Frontend Changes

The frontend has been updated to:
- Use the backend API for authentication
- Send orders to the backend
- Fetch order history from the backend

## Database Schema

- `users`: id, name, email, password, created_at
- `menu_items`: id, name, price, category, description, image_url
- `orders`: id, user_id, items (JSON), total, status, created_at