# 🌾 AnnaSetu

## AI-Powered Smart Ration Distribution & Queue Management System

AnnaSetu is a full-stack GovTech platform designed to modernize the Public Distribution System (PDS) by connecting beneficiaries, Fair Price Shops (FPS), dealers, and government administrators through a unified digital platform.

The system combines AI-powered services, digital ration tokens, intelligent queue management, multilingual translation, beneficiary verification, inventory management, fraud detection, and home-delivery workflows.

---

## 🚀 Key Features

### 👤 Beneficiary Management

- Beneficiary registration and profile management
- Ration card and Aadhaar metadata management
- Family member and entitlement tracking
- Assigned Fair Price Shop (FPS) management
- Beneficiary verification
- Transaction history
- Grievance management

### 🏪 Fair Price Shop & Dealer Management

- FPS registration and management
- Dealer assignment to FPS shops
- Shop information and location management
- Inventory and stock tracking
- Queue monitoring
- Dealer dashboard
- Beneficiary assignment

### 🎟️ Digital Token & Queue Management

- Digital QR token generation
- AI-powered queue scheduling
- Real-time queue position
- Estimated waiting time
- Priority queue support
- Token status management
- Duplicate active-token prevention

### 🚚 Home Delivery

- Home-delivery request creation
- Delivery address and preferred time slot
- Delivery workflow tracking
- Delivery status progression:

  `PENDING → ACCEPTED → PREPARING → READY → OUT FOR DELIVERY → DELIVERED`

- Home delivery is handled separately from the physical FPS token queue

### 🤖 AI-Powered Features

- AI queue scheduling
- AI-powered multilingual website translation
- AI beneficiary verification
- AI fraud detection
- AI notification generation
- AI analytics and insights
- AI grievance resolution
- AnnaMitra AI assistant

### 🌐 Multilingual Support

- English
- Hindi
- Kannada
- AI-powered translation of website content
- Dynamic translation of website interface content

### 📦 Ration & Inventory Management

- Monthly ration entitlement calculation
- Rice, wheat and sugar quota tracking
- Monthly quota consumption tracking
- Remaining quota calculation
- FPS inventory management
- Stock availability monitoring
- Low-stock detection

### 🔐 Security & Authentication

- Role-based authentication
- Beneficiary authentication
- Dealer authentication
- Government administrator authentication
- JWT-based authentication
- Protected API endpoints
- Session persistence

### 📊 Admin & Analytics

- Government officer dashboard
- PDS analytics
- Shop performance monitoring
- Fraud alerts
- Inventory monitoring
- Beneficiary management
- Dealer management
- Transaction monitoring

---

# 🤖 Integrated AI Agents

AnnaSetu integrates multiple specialized AI agents for different PDS workflows.

### 1. Queue Scheduling Agent

Recommends optimal time slots and helps reduce beneficiary waiting time.

### 2. Inventory & Demand Forecasting Agent

Analyzes family sizes and consumption patterns to estimate ration demand.

### 3. Fraud Detection Agent

Analyzes transaction and verification patterns to identify suspicious activity.

### 4. Notification Agent

Generates notification content for token bookings, queue updates, and other events.

### 5. AnnaMitra AI Assistant

Provides conversational assistance for beneficiaries regarding ration services, FPS information, entitlements, and grievances.

### 6. Analytics & Insights Agent

Generates operational insights related to PDS efficiency and shop performance.

### 7. Grievance Resolution Agent

Helps categorize complaints, assess severity, and assist with resolution workflows.

### 8. Beneficiary Verification Agent

Validates beneficiary information and calculates entitlement-related information.

---

# 🏗️ System Architecture

```text
                    ┌──────────────────────┐
                    │        User          │
                    │ Beneficiary / Dealer │
                    │       / Admin        │
                    └──────────┬───────────┘
                               │
                               ▼
                    ┌──────────────────────┐
                    │    React Frontend    │
                    │  TypeScript + Vite   │
                    │     Tailwind CSS     │
                    └──────────┬───────────┘
                               │
                               │ REST APIs
                               ▼
                    ┌──────────────────────┐
                    │    FastAPI Backend   │
                    │        Python        │
                    └──────────┬───────────┘
                               │
              ┌────────────────┼────────────────┐
              │                │                │
              ▼                ▼                ▼
       ┌────────────┐   ┌─────────────┐  ┌──────────────┐
       │ PostgreSQL │   │ AI Services │  │Authentication│
       │ / Supabase │   │ Gemini API  │  │  JWT/OAuth2  │
       └────────────┘   └─────────────┘  └──────────────┘