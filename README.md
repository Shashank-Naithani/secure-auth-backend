# 🔐 SecureAuth – Advanced MERN Authentication System

SecureAuth is a **production-grade authentication and session management backend** built using **Node.js, Express, MongoDB, JWT, and Passport.js**.  
It is designed with **enterprise-level security**, scalability, and real-world best practices in mind.

This backend seamlessly integrates with modern frontends (React / Next.js) using **HTTP-only cookies** and supports **OTP authentication, Google OAuth, refresh token rotation, and session control**.

---

## 🚀 Key Features

### 🔑 Authentication

- OTP-based **User Registration**
- OTP-based **Forgot / Reset Password**
- Secure **Login / Logout**
- **Google OAuth 2.0** Sign-In (Passport.js)
- Email verification with OTP
- Trusted email domain validation

### 🛡️ Security

- JWT **Access + Refresh Token** strategy
- **HTTP-only cookies** (XSS-safe)
- Refresh token **rotation**
- Refresh token **reuse detection**
- Max session enforcement per user
- Session-based device tracking
- Password hashing using **bcrypt**
- Helmet security headers
- IP & Country-based access restriction
- Global & sensitive API rate limiting

### 🖥️ Session Management

- View active sessions (device + IP)
- Identify **current session**
- Logout current session
- Logout all sessions
- Revoke specific device session

### 📦 Architecture Highlights

- Clean MVC structure
- Centralized error handling
- Custom API response format
- Environment-based configuration validation
- TTL-based OTP & refresh token cleanup (MongoDB)

---

## 🧱 Tech Stack

### Backend

- **Node.js**
- **Express.js**
- **MongoDB + Mongoose**
- **JWT**
- **Passport.js (Google OAuth)**
- **Nodemailer**
- **Cloudinary**
- **Express Rate Limit**
- **Helmet**
- **Fast GeoIP**

### Frontend (Expected Integration)

- React / Next.js
- Axios with `withCredentials: true`
- Redux Toolkit (optional)
- Protected routes via `/auth/current-user`

---

## 📂 Project Structure

backend/
├── src/
│ ├── config/
│ │ ├── db.js
│ │ ├── envConfig.js
│ │ └── passportGoogle.js
│ ├── controllers/
│ │ ├── authControllers.js
│ │ └── userControllers.js
│ ├── middleware/
│ │ ├── authMiddleware.js
│ │ ├── apiLimiterMiddleware.js
│ │ └── errorMiddleware.js
│ ├── models/
│ │ ├── UserModel.js
│ │ ├── RefreshTokenModel.js
│ │ └── OtpModel.js
│ ├── routes/
│ │ ├── authRoutes.js
│ │ └── userRoutes.js
│ ├── utils/
│ │ ├── JwtUtils.js
│ │ ├── OtpUtils.js
│ │ ├── enforceMaxSession.js
│ │ ├── validateTrustedEmailDomain.js
│ │ └── restrictIPMiddleware.js
│ └── app.js
├── index.js
└── package.json

---

## 🔐 Authentication Flow (High Level)

1. User registers → OTP sent to email
2. OTP verified → Account created
3. Login generates:
   - Short-lived **Access Token**
   - Long-lived **Refresh Token**
4. Tokens stored in **HTTP-only cookies**
5. Access token expires → Refresh token rotates
6. Each login creates a **device-based session**
7. Session limits enforced automatically

---

## 🌐 API Endpoints

### Auth Routes

POST /api/v1/auth/send-otp  
POST /api/v1/auth/register  
POST /api/v1/auth/login  
POST /api/v1/auth/reset-password  
POST /api/v1/auth/change-password  
POST /api/v1/auth/refresh  
GET /api/v1/auth/current-user  
POST /api/v1/auth/logout  
GET /api/v1/auth/google  
GET /api/v1/auth/google/callback

### User Routes

GET /api/v1/user/sessions  
POST /api/v1/user/logout-all  
DELETE /api/v1/user/sessions/:sessionId

---

## ⚙️ Environment Variables (Backend)

Create a `.env` file in the backend root:

```env
# Server Config
PORT=5000
NODE_ENV=development

# Database Config
MONGO_URI=mongodb://localhost:27017/

# Client Config
CLIENT_URL=http://localhost:5173

# API Limiter Config
GLOBAL_API_WINDOW=15
GLOBAL_API_LIMIT=100
SENSITIVE_API_WINDOW=10
SENSITIVE_API_LIMIT=5000

# Email (NodeMailer)
EMAIL_HOST=smtp.gmail.com
EMAIL_PORT=465
EMAIL_SECURE=true
EMAIL_USER=your_email@gmail.com
EMAIL_PASS=your_app_password
EMAIL_FROM="SecureAuth <no-reply@secureauth.com>"

# OTP Config
OTP_EXPIRY=15

# JWT & Session Config
JWT_ACCESS_SECRET=your_access_secret
JWT_REFRESH_SECRET=your_refresh_secret
ACCESS_TOKEN_EXPIRES=15
REFRESH_TOKEN_EXPIRES=7
MAX_SESSIONS=3

# Google OAuth
GOOGLE_CLIENT_ID=
GOOGLE_CLIENT_SECRET=
GOOGLE_CALLBACK_URL=

# Cloudinary
CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=
```

⚠️ The application will fail fast if any required environment variable is missing.

🧪 Development
npm install
npm run dev

🏗️ Production Ready

✔ Secure cookies
✔ Token rotation
✔ Session revocation
✔ Rate limiting
✔ IP restriction
✔ OTP TTL cleanup
✔ Centralized error handling

👨‍💻 Author
Shashank Naithani
MERN Stack Developer | Secure Systems Enthusiast

---

✅ Final Verdict
This project is **not a tutorial project** — it’s a **real-world, enterprise authentication system**.
