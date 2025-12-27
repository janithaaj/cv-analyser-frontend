# Quick Backend Setup Guide

## Prerequisites
- Node.js 18+ installed
- MongoDB installed and running (or MongoDB Atlas account)
- npm or yarn package manager

## Quick Start

### 1. Create Backend Directory
```bash
cd /Users/janitha/Documents/cv-analyser
mkdir backend
cd backend
```

### 2. Initialize Project
```bash
npm init -y
```

### 3. Install Dependencies
```bash
# Core
npm install express cors helmet dotenv
npm install jsonwebtoken bcrypt
npm install multer pdf-parse
npm install zod
npm install mongoose

# Dev Dependencies
npm install -D typescript @types/node @types/express @types/cors
npm install -D @types/jsonwebtoken @types/bcrypt @types/multer
npm install -D ts-node nodemon @types/pdf-parse @types/mongoose
```

### 4. Create Directory Structure
```bash
mkdir -p src/{config,controllers,services,middleware,routes,models,utils,types}
mkdir -p uploads/cvs
```

### 5. Setup Environment
Create `.env` file:
```env
NODE_ENV=development
PORT=3000
MONGODB_URI=mongodb://localhost:27017/cv_analyser
JWT_SECRET=your-secret-key-change-this
JWT_REFRESH_SECRET=your-refresh-secret-key-change-this
CORS_ORIGIN=http://localhost:5174
```

### 6. Create Database Configuration
Create `src/config/database.ts`:
```typescript
import mongoose from 'mongoose';

export const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGODB_URI!);
    console.log(`MongoDB Connected: ${conn.connection.host}`);
  } catch (error) {
    console.error('Database connection error:', error);
    process.exit(1);
  }
};
```

### 7. Update package.json scripts
```json
{
  "scripts": {
    "dev": "nodemon --exec ts-node src/app.ts",
    "build": "tsc",
    "start": "node dist/app.js"
  }
}
```

### 8. Start Development Server
```bash
npm run dev
```

The backend will be available at `http://localhost:3000`

