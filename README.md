# ShopSphere — Full-Stack E-Commerce Application

ShopSphere is a clean, beginner-to-intermediate full-stack e-commerce web application built with **Java 21**, **Spring Boot 3**, **PostgreSQL**, **React**, and **Tailwind CSS**. It is designed to demonstrate practical layered backend architecture, JWT authentication, transactional order management, sandbox payments, and REST API integration without unnecessary complexity.

---

## Table of Contents

1. [Features](#features)
2. [Technologies Used](#technologies-used)
3. [Project Structure](#project-structure)
4. [Architecture Explanation](#architecture-explanation)
5. [Database Schema Overview](#database-schema-overview)
6. [Prerequisites](#prerequisites)
7. [Seeded Demo Accounts](#seeded-demo-accounts)
8. [Local Setup & Execution](#local-setup--execution)
9. [Database Configuration](#database-configuration)
10. [Payment Sandbox Configuration](#payment-sandbox-configuration)
11. [API Endpoints](#api-endpoints)
12. [Swagger / OpenAPI Documentation](#swagger--openapi-documentation)
13. [Running Tests](#running-tests)
14. [Docker & Compose Setup](#docker--compose-setup)
15. [Screenshots](#screenshots)

---

## Features

- **User Authentication & Authorization**: Registration, login, logout, BCrypt password hashing, stateless JWT authentication, and `CUSTOMER` / `ADMIN` role protection.
- **Product & Category Catalog**: Browse all products, inspect details, search by name, filter by category, view real-time stock quantities, and let admins add, edit, or delete products and categories.
- **Shopping Cart**: Add items, adjust quantities, remove items, clear cart, calculate totals dynamically, and enforce available stock limits.
- **Order Management**: Transactional order creation from the cart, unique `ORD-YYYYMMDD-XXXXXX` order IDs, automatic stock deduction (and restoration on cancellation), customer order history, and admin fulfillment status updates (`PLACED`, `CONFIRMED`, `SHIPPED`, `DELIVERED`, `CANCELLED`).
- **Payment Sandbox**: Built-in safe mock payment flow supporting both **success** and **failure** simulations plus optional **Razorpay Test Mode** integration via environment variables. No card details or API secrets are stored in source code.
- **Admin Dashboard**: Summary counts (total products, registered customers, total orders), recent orders overview, product management page, and order management page.

---

## Technologies Used

### Backend
- Java 21
- Spring Boot 3.5.7
- Spring Web, Spring Data JPA, Hibernate
- Spring Security & JJWT 0.12.6
- Jakarta Bean Validation
- PostgreSQL (primary database) & H2 (automated tests / optional `dev` profile)
- Springdoc OpenAPI / Swagger UI 2.8.8
- JUnit 5, Mockito, Spring Boot Test, MockMvc
- Maven

### Frontend
- React 18 & Vite 6
- JavaScript (ES Modules)
- Tailwind CSS 3
- React Router DOM 6
- Axios

### Tooling & Deployment
- Docker & Docker Compose
- Nginx (serves React bundle and proxies `/api` in Docker)
- Git / GitHub / Postman

---

## Project Structure

```text
shopsphere/
  backend/
    src/main/java/com/shopsphere/backend/
      config/         # CORS, OpenAPI/Swagger, and DataInitializer seed data
      controller/     # REST controllers (thin layer delegating to services)
      dto/
        request/      # Validated request payloads
        response/     # API response objects
      entity/         # JPA entities and enums
      exception/      # Custom exceptions and GlobalExceptionHandler
      repository/     # Spring Data JPA repositories
      security/       # JwtUtil, filter, UserDetailsService, SecurityConfig
      service/        # Business logic and DTO mapping
    src/main/resources/
      application.properties
      application-dev.properties
    src/test/java/    # JUnit 5 + Mockito unit tests and MockMvc integration tests
    Dockerfile
    pom.xml
  frontend/
    src/
      api/            # Axios client and endpoint service wrappers
      components/     # Navbar, Footer, ProductCard, ProtectedRoute, badges/alerts
      context/        # AuthContext and CartContext
      pages/          # 11 storefront and admin pages
      utils/          # Currency and date formatters
    Dockerfile
    nginx.conf
    package.json
  docker-compose.yml
  .env.example
  README.md
```

---

## Architecture Explanation

The backend follows a standard **layered monolithic architecture**:

```text
React Frontend (Axios + JWT)
        │
        ▼
  Controller Layer     → Validates input DTOs, applies authorization, returns HTTP status codes
        │
        ▼
   Service Layer       → Contains business rules, transactions (@Transactional), and DTO mapping
        │
        ▼
  Repository Layer     → Spring Data JPA interfaces executing SQL queries via Hibernate
        │
        ▼
   PostgreSQL DB
```

- **Security Flow**: Users authenticate via `/api/auth/login` or `/api/auth/register` and receive a signed JWT containing their email, role, and user ID. `JwtAuthenticationFilter` reads the `Authorization: Bearer <token>` header on incoming requests and populates Spring's `SecurityContext`.
- **Exception Handling**: `GlobalExceptionHandler` translates validation failures, missing resources, duplicate emails, stock conflicts, and authorization errors into consistent JSON `ErrorResponse` objects.
- **DTO Separation**: Entities are never returned directly from controllers; `DtoMapper` converts them to request/response DTOs.

---

## Database Schema Overview

| Table | Key Columns & Relationships |
| :--- | :--- |
| `users` | `id` (PK), `name`, `email` (unique + indexed), `password` (BCrypt), `role`, `created_at` |
| `categories` | `id` (PK), `name` (unique), `description` |
| `products` | `id` (PK), `name` (indexed), `description`, `price`, `stock_quantity`, `image_url`, `category_id` (FK → `categories.id`, indexed) |
| `carts` | `id` (PK), `user_id` (unique FK → `users.id`), `updated_at` |
| `cart_items` | `id` (PK), `cart_id` (FK → `carts.id`), `product_id` (FK → `products.id`), `quantity` — unique `(cart_id, product_id)` |
| `orders` | `id` (PK), `order_number` (unique + indexed), `user_id` (FK → `users.id`, indexed), `total_amount`, `status` (indexed), `shipping_address`, `phone` |
| `order_items` | `id` (PK), `order_id` (FK → `orders.id`), `product_id` (FK → `products.id`), `product_name`, `unit_price`, `quantity`, `subtotal` |
| `payments` | `id` (PK), `order_id` (unique FK → `orders.id`), `provider`, `gateway_order_id` (indexed), `transaction_reference` (indexed), `amount`, `currency`, `status`, `failure_reason` |

---

## Prerequisites

- **Java 21 JDK**
- **Maven 3.9+**
- **Node.js 20+** and **npm**
- **PostgreSQL 15+** (optional if running with the H2 `dev` profile)
- **Docker Desktop** (optional, for containerized execution)

---

## Seeded Demo Accounts

On startup, `DataInitializer` automatically seeds 5 categories, 10 products, and 2 accounts (if they do not already exist):

| Role | Email | Password |
| :--- | :--- | :--- |
| `ADMIN` | `admin@shopsphere.com` | `Admin@123` |
| `CUSTOMER` | `customer@shopsphere.com` | `Customer@123` |

> **Note:** Change seeded credentials and `JWT_SECRET` before deploying to any public environment.

---

## Local Setup & Execution

### 1. Clone the repository
```bash
git clone <your-repo-url>
cd shopsphere
```

### 2. Run the Backend

#### Option A: With PostgreSQL (default)
1. Create a database named `shopsphere` in PostgreSQL.
2. Export your credentials (or rely on defaults `postgres` / `postgres`):
   ```bash
   export DB_URL=jdbc:postgresql://localhost:5432/shopsphere
   export DB_USERNAME=postgres
   export DB_PASSWORD=postgres
   ```
3. Start the server:
   ```bash
   cd backend
   mvn spring-boot:run
   ```

#### Option B: Quick Local Run with H2 (`dev` profile)
If PostgreSQL is not installed locally, start the backend in PostgreSQL-compatible in-memory mode:
```bash
cd backend
mvn spring-boot:run -Dspring-boot.run.profiles=dev
```

The API runs on `http://localhost:8080`.

### 3. Run the Frontend
In a separate terminal:
```bash
cd frontend
npm install
npm run dev
```

The frontend runs on `http://localhost:5173` and automatically proxies `/api` requests to `http://localhost:8080`.

---

## Database Configuration

Backend database settings live in `backend/src/main/resources/application.properties` and read environment variables with local defaults:

| Environment Variable | Default | Purpose |
| :--- | :--- | :--- |
| `SERVER_PORT` | `8080` | Backend HTTP port |
| `DB_URL` | `jdbc:postgresql://localhost:5432/shopsphere` | JDBC connection URL |
| `DB_USERNAME` | `postgres` | Database user |
| `DB_PASSWORD` | `postgres` | Database password |
| `JWT_SECRET` | *(dev fallback)* | HS256 signing secret (min 32 bytes) |
| `JWT_EXPIRATION_MS` | `86400000` | Token lifetime (24 hours) |
| `CORS_ALLOWED_ORIGINS` | `http://localhost:5173,http://localhost:3000` | Allowed frontend origins |

---

## Payment Sandbox Configuration

By default, ShopSphere leaves `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET` empty and operates in **Mock Sandbox Mode (`RAZORPAY_MOCK`)**, allowing customers to click **Simulate Payment Success** or **Simulate Payment Failure** on the Checkout and My Orders pages.

To enable real **Razorpay Test Mode**:
1. Create a Razorpay account and generate Test API Keys from the Razorpay Dashboard.
2. Set environment variables when starting the backend (never commit them):
   ```bash
   export RAZORPAY_KEY_ID=rzp_test_xxxxxxxxxxxx
   export RAZORPAY_KEY_SECRET=xxxxxxxxxxxxxxxxxxxx
   ```
3. Restart the backend. `PaymentService` will create real test orders via `https://api.razorpay.com/v1/orders` and verify HMAC-SHA256 signatures on `/api/payments/verify`.

---

## API Endpoints

### Health & Authentication
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Public | Service health check |
| `POST` | `/api/auth/register` | Public | Register a new `CUSTOMER` account |
| `POST` | `/api/auth/login` | Public | Login and receive a JWT token |
| `POST` | `/api/auth/logout` | Public | Stateless logout acknowledgment |
| `GET` | `/api/auth/me` | Authenticated | Fetch currently signed-in user profile |

### Products & Categories
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/categories` | Public | List all categories |
| `GET` | `/api/categories/{id}` | Public | Get category by ID |
| `POST` | `/api/categories` | `ADMIN` | Create a category |
| `PUT` | `/api/categories/{id}` | `ADMIN` | Update a category |
| `DELETE` | `/api/categories/{id}` | `ADMIN` | Delete an empty category |
| `GET` | `/api/products?search=&categoryId=` | Public | List/search/filter products |
| `GET` | `/api/products/{id}` | Public | Get product details |
| `POST` | `/api/products` | `ADMIN` | Create a product |
| `PUT` | `/api/products/{id}` | `ADMIN` | Update a product |
| `DELETE` | `/api/products/{id}` | `ADMIN` | Delete an unreferenced product |

### Shopping Cart
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/cart` | Authenticated | Get the user's cart |
| `POST` | `/api/cart/items` | Authenticated | Add product to cart (stock checked) |
| `PUT` | `/api/cart/items/{itemId}` | Authenticated | Update cart item quantity |
| `DELETE` | `/api/cart/items/{itemId}` | Authenticated | Remove cart item |
| `DELETE` | `/api/cart` | Authenticated | Clear cart |

### Orders & Payments
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/orders` | Authenticated | Place order transactionally from cart |
| `GET` | `/api/orders/my` | Authenticated | View current customer's order history |
| `GET` | `/api/orders/{id}` | Owner / `ADMIN` | View single order details |
| `POST` | `/api/payments/orders/{orderId}/initiate` | Owner / `ADMIN` | Start or retry a sandbox payment |
| `POST` | `/api/payments/verify` | Owner / `ADMIN` | Record mock outcome or verify Razorpay signature |

### Admin
| Method | Endpoint | Access | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/admin/dashboard` | `ADMIN` | Counts and 5 most recent orders |
| `GET` | `/api/admin/orders` | `ADMIN` | List all customer orders |
| `PUT` | `/api/admin/orders/{orderId}/status` | `ADMIN` | Update order fulfillment status |

---

## Swagger / OpenAPI Documentation

Once the backend is running, open:
- **Swagger UI**: `http://localhost:8080/swagger-ui.html`
- **OpenAPI JSON**: `http://localhost:8080/v3/api-docs`

Click **Authorize** in Swagger UI and paste your JWT token (without the `Bearer ` prefix) to test protected endpoints.

---

## Running Tests

Backend tests include unit tests (`AuthServiceTest`, `ProductServiceTest`, `CartServiceTest`, `OrderServiceTest`) and an end-to-end MockMvc integration suite (`ShopSphereIntegrationTest`) running against an isolated H2 PostgreSQL-mode database.

```bash
cd backend
mvn test
```

To verify the production frontend bundle:
```bash
cd frontend
npm run build
```

---

## Docker & Compose Setup

Copy `.env.example` to `.env` if you want to customize database credentials or payment keys, then run:

```bash
docker compose up --build
```

Services started:
- **Frontend (Nginx)**: `http://localhost:3000`
- **Backend API**: `http://localhost:8080`
- **Swagger UI**: `http://localhost:8080/swagger-ui.html`
- **PostgreSQL 16**: `localhost:5432`

To stop the stack:
```bash
docker compose down
```

(Add `-v` if you also want to remove the persisted PostgreSQL volume.)

---

## Screenshots

Add screenshots of your running application here:

- `docs/screenshots/home.png` — Home Page & Featured Products
- `docs/screenshots/products.png` — Product Catalog with Search & Filters
- `docs/screenshots/cart-checkout.png` — Shopping Cart & Sandbox Checkout
- `docs/screenshots/orders.png` — My Orders Page
- `docs/screenshots/admin-dashboard.png` — Admin Dashboard & Order Management
