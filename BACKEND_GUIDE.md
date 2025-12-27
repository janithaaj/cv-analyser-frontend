# Backend Development Guide - HR CV Analyser

## Table of Contents
1. [Technology Stack](#technology-stack)
2. [Project Structure](#project-structure)
3. [Database Schema](#database-schema)
4. [API Endpoints](#api-endpoints)
5. [Authentication & Authorization](#authentication--authorization)
6. [File Upload & CV Processing](#file-upload--cv-processing)
7. [Environment Configuration](#environment-configuration)
8. [Installation & Setup](#installation--setup)
9. [Implementation Details](#implementation-details)

---

## Technology Stack

### Core Framework
- **Node.js** (v18+)
- **Express.js** - Web framework
- **TypeScript** - Type safety

### Database
- **MongoDB** - NoSQL database
- **Mongoose** - MongoDB object modeling for Node.js
- **Redis** (optional) - Caching and session management

### Authentication
- **JWT (jsonwebtoken)** - Token-based authentication
- **bcrypt** - Password hashing

### File Handling
- **Multer** - File upload middleware
- **pdf-parse** - PDF parsing for CVs
- **mammoth** - DOCX parsing (optional)

### CV Analysis
- **Natural Language Processing** (NLP)
- **OpenAI API** (optional) - For advanced CV analysis
- **pdf2json** - PDF to JSON conversion

### Validation
- **Zod** or **Joi** - Request validation

### Utilities
- **dotenv** - Environment variables
- **cors** - Cross-origin resource sharing
- **helmet** - Security headers
- **express-rate-limit** - Rate limiting
- **winston** or **morgan** - Logging

---

## Project Structure

```
backend/
├── src/
│   ├── config/
│   │   ├── database.ts
│   │   ├── redis.ts
│   │   └── env.ts
│   ├── controllers/
│   │   ├── auth.controller.ts
│   │   ├── jobs.controller.ts
│   │   ├── cvs.controller.ts
│   │   ├── candidates.controller.ts
│   │   ├── interviews.controller.ts
│   │   └── reports.controller.ts
│   ├── services/
│   │   ├── auth.service.ts
│   │   ├── jobs.service.ts
│   │   ├── cvs.service.ts
│   │   ├── candidates.service.ts
│   │   ├── interviews.service.ts
│   │   ├── reports.service.ts
│   │   └── cv-analysis.service.ts
│   ├── middleware/
│   │   ├── auth.middleware.ts
│   │   ├── error.middleware.ts
│   │   ├── validation.middleware.ts
│   │   └── upload.middleware.ts
│   ├── routes/
│   │   ├── auth.routes.ts
│   │   ├── jobs.routes.ts
│   │   ├── cvs.routes.ts
│   │   ├── candidates.routes.ts
│   │   ├── interviews.routes.ts
│   │   └── reports.routes.ts
│   ├── models/
│   │   ├── User.model.ts
│   │   ├── Job.model.ts
│   │   ├── CV.model.ts
│   │   ├── Candidate.model.ts
│   │   ├── Interview.model.ts
│   │   └── Report.model.ts
│   ├── utils/
│   │   ├── logger.ts
│   │   ├── errors.ts
│   │   └── helpers.ts
│   ├── types/
│   │   └── index.ts
│   └── app.ts
├── uploads/
│   └── cvs/
├── .env
├── .env.example
├── package.json
├── tsconfig.json
└── README.md
```

---

## Database Schema

### Mongoose Models

#### User Model

```typescript
// src/models/User.model.ts
import mongoose, { Schema, Document } from 'mongoose';

export interface IUser extends Document {
  email: string;
  password: string;
  name: string;
  role: 'HR' | 'ADMIN' | 'MANAGER';
  createdAt: Date;
  updatedAt: Date;
}

const UserSchema = new Schema<IUser>({
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true
  },
  password: {
    type: String,
    required: true,
    minlength: 6
  },
  name: {
    type: String,
    required: true,
    trim: true
  },
  role: {
    type: String,
    enum: ['HR', 'ADMIN', 'MANAGER'],
    default: 'HR'
  }
}, {
  timestamps: true
});

export default mongoose.model<IUser>('User', UserSchema);
```

#### Job Model

```typescript
// src/models/Job.model.ts
import mongoose, { Schema, Document } from 'mongoose';

export interface IJob extends Document {
  title: string;
  description?: string;
  company: string;
  location: string;
  type: 'FULL_TIME' | 'PART_TIME' | 'CONTRACT' | 'INTERNSHIP';
  status: 'DRAFT' | 'ACTIVE' | 'CLOSED';
  postedDate: Date;
  views: number;
  userId: mongoose.Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const JobSchema = new Schema<IJob>({
  title: {
    type: String,
    required: true,
    trim: true
  },
  description: {
    type: String,
    trim: true
  },
  company: {
    type: String,
    required: true,
    trim: true
  },
  location: {
    type: String,
    required: true,
    trim: true
  },
  type: {
    type: String,
    enum: ['FULL_TIME', 'PART_TIME', 'CONTRACT', 'INTERNSHIP'],
    required: true
  },
  status: {
    type: String,
    enum: ['DRAFT', 'ACTIVE', 'CLOSED'],
    default: 'DRAFT'
  },
  postedDate: {
    type: Date,
    default: Date.now
  },
  views: {
    type: Number,
    default: 0
  },
  userId: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: true
  }
}, {
  timestamps: true
});

export default mongoose.model<IJob>('Job', JobSchema);
```

#### CV Model

```typescript
// src/models/CV.model.ts
import mongoose, { Schema, Document } from 'mongoose';

export interface ICV extends Document {
  fileName: string;
  filePath: string;
  fileSize: number;
  mimeType: string;
  status: 'UPLOADED' | 'ANALYZING' | 'ANALYZED' | 'FAILED';
  matchScore?: number;
  jobId?: mongoose.Types.ObjectId;
  candidateId: mongoose.Types.ObjectId;
  analysisData?: any;
  uploadedAt: Date;
  analyzedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const CVSchema = new Schema<ICV>({
  fileName: {
    type: String,
    required: true
  },
  filePath: {
    type: String,
    required: true
  },
  fileSize: {
    type: Number,
    required: true
  },
  mimeType: {
    type: String,
    required: true
  },
  status: {
    type: String,
    enum: ['UPLOADED', 'ANALYZING', 'ANALYZED', 'FAILED'],
    default: 'UPLOADED'
  },
  matchScore: {
    type: Number,
    min: 0,
    max: 100
  },
  jobId: {
    type: Schema.Types.ObjectId,
    ref: 'Job'
  },
  candidateId: {
    type: Schema.Types.ObjectId,
    ref: 'Candidate',
    required: true
  },
  analysisData: {
    type: Schema.Types.Mixed
  },
  uploadedAt: {
    type: Date,
    default: Date.now
  },
  analyzedAt: {
    type: Date
  }
}, {
  timestamps: true
});

export default mongoose.model<ICV>('CV', CVSchema);
```

#### Candidate Model

```typescript
// src/models/Candidate.model.ts
import mongoose, { Schema, Document } from 'mongoose';

export interface ICandidate extends Document {
  name: string;
  email: string;
  phone?: string;
  location?: string;
  experience?: string;
  skills: string[];
  matchScore?: number;
  status: 'NEW' | 'SHORTLISTED' | 'INTERVIEWED' | 'OFFERED' | 'HIRED' | 'REJECTED';
  jobId?: mongoose.Types.ObjectId;
  lastContact?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const CandidateSchema = new Schema<ICandidate>({
  name: {
    type: String,
    required: true,
    trim: true
  },
  email: {
    type: String,
    required: true,
    lowercase: true,
    trim: true
  },
  phone: {
    type: String,
    trim: true
  },
  location: {
    type: String,
    trim: true
  },
  experience: {
    type: String,
    trim: true
  },
  skills: [{
    type: String,
    trim: true
  }],
  matchScore: {
    type: Number,
    min: 0,
    max: 100
  },
  status: {
    type: String,
    enum: ['NEW', 'SHORTLISTED', 'INTERVIEWED', 'OFFERED', 'HIRED', 'REJECTED'],
    default: 'NEW'
  },
  jobId: {
    type: Schema.Types.ObjectId,
    ref: 'Job'
  },
  lastContact: {
    type: Date
  }
}, {
  timestamps: true
});

export default mongoose.model<ICandidate>('Candidate', CandidateSchema);
```

#### Interview Model

```typescript
// src/models/Interview.model.ts
import mongoose, { Schema, Document } from 'mongoose';

export interface IInterview extends Document {
  candidateId: mongoose.Types.ObjectId;
  jobId?: mongoose.Types.ObjectId;
  interviewerId: mongoose.Types.ObjectId;
  date: Date;
  time: string;
  duration: number; // in minutes
  type: 'VIDEO_CALL' | 'IN_PERSON' | 'PHONE';
  location: string;
  status: 'SCHEDULED' | 'COMPLETED' | 'CANCELLED' | 'RESCHEDULED';
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

const InterviewSchema = new Schema<IInterview>({
  candidateId: {
    type: Schema.Types.ObjectId,
    ref: 'Candidate',
    required: true
  },
  jobId: {
    type: Schema.Types.ObjectId,
    ref: 'Job'
  },
  interviewerId: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  date: {
    type: Date,
    required: true
  },
  time: {
    type: String,
    required: true
  },
  duration: {
    type: Number,
    required: true,
    min: 15
  },
  type: {
    type: String,
    enum: ['VIDEO_CALL', 'IN_PERSON', 'PHONE'],
    required: true
  },
  location: {
    type: String,
    required: true,
    trim: true
  },
  status: {
    type: String,
    enum: ['SCHEDULED', 'COMPLETED', 'CANCELLED', 'RESCHEDULED'],
    default: 'SCHEDULED'
  },
  notes: {
    type: String,
    trim: true
  }
}, {
  timestamps: true
});

export default mongoose.model<IInterview>('Interview', InterviewSchema);
```

#### Report Model

```typescript
// src/models/Report.model.ts
import mongoose, { Schema, Document } from 'mongoose';

export interface IReport extends Document {
  name: string;
  type: 'MONTHLY' | 'QUARTERLY' | 'YEARLY' | 'CUSTOM';
  data: any;
  filePath?: string;
  userId: mongoose.Types.ObjectId;
  generatedAt: Date;
  createdAt: Date;
}

const ReportSchema = new Schema<IReport>({
  name: {
    type: String,
    required: true,
    trim: true
  },
  type: {
    type: String,
    enum: ['MONTHLY', 'QUARTERLY', 'YEARLY', 'CUSTOM'],
    required: true
  },
  data: {
    type: Schema.Types.Mixed,
    required: true
  },
  filePath: {
    type: String
  },
  userId: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  generatedAt: {
    type: Date,
    default: Date.now
  }
}, {
  timestamps: true
});

export default mongoose.model<IReport>('Report', ReportSchema);
```

---

## API Endpoints

### Base URL: `/api`

### Authentication Endpoints

```
POST   /api/auth/register     - Register new user
POST   /api/auth/login        - Login user
POST   /api/auth/logout       - Logout user
POST   /api/auth/refresh      - Refresh access token
GET    /api/auth/me           - Get current user
```

### Jobs Endpoints

```
GET    /api/jobs              - Get all jobs (with filters)
POST   /api/jobs              - Create new job
GET    /api/jobs/:id          - Get job by ID
PUT    /api/jobs/:id          - Update job
DELETE /api/jobs/:id          - Delete job
GET    /api/jobs/:id/stats    - Get job statistics
```

### CVs Endpoints

```
GET    /api/cvs               - Get all CVs (with filters)
POST   /api/cvs/upload        - Upload CV file
GET    /api/cvs/:id           - Get CV by ID
POST   /api/cvs/:id/analyze   - Analyze CV
DELETE /api/cvs/:id           - Delete CV
GET    /api/cvs/:id/download  - Download CV file
```

### Candidates Endpoints

```
GET    /api/candidates        - Get all candidates (with filters)
GET    /api/candidates/:id    - Get candidate by ID
PUT    /api/candidates/:id    - Update candidate
DELETE /api/candidates/:id    - Delete candidate
POST   /api/candidates/rank   - Rank candidates for a job
GET    /api/candidates/:id/cvs - Get candidate's CVs
```

### Interviews Endpoints

```
GET    /api/interviews        - Get all interviews (with filters)
POST   /api/interviews        - Schedule interview
GET    /api/interviews/:id    - Get interview by ID
PUT    /api/interviews/:id    - Update interview
DELETE /api/interviews/:id    - Cancel interview
GET    /api/interviews/upcoming - Get upcoming interviews
```

### Reports Endpoints

```
GET    /api/reports           - Get all reports
POST   /api/reports/generate  - Generate new report
GET    /api/reports/:id       - Get report by ID
GET    /api/reports/:id/download - Download report
DELETE /api/reports/:id       - Delete report
```

---

## Authentication & Authorization

### JWT Implementation

```typescript
// src/utils/jwt.ts
import jwt from 'jsonwebtoken';

const JWT_SECRET = process.env.JWT_SECRET!;
const JWT_REFRESH_SECRET = process.env.JWT_REFRESH_SECRET!;

export const generateTokens = (userId: string, email: string) => {
  const accessToken = jwt.sign(
    { userId, email },
    JWT_SECRET,
    { expiresIn: '15m' }
  );
  
  const refreshToken = jwt.sign(
    { userId, email },
    JWT_REFRESH_SECRET,
    { expiresIn: '7d' }
  );
  
  return { accessToken, refreshToken };
};

export const verifyToken = (token: string, secret: string) => {
  return jwt.verify(token, secret);
};
```

### Auth Middleware

```typescript
// src/middleware/auth.middleware.ts
import { Request, Response, NextFunction } from 'express';
import { verifyToken } from '../utils/jwt';

export const authenticate = async (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader?.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Unauthorized' });
    }
    
    const token = authHeader.substring(7);
    const decoded = verifyToken(token, process.env.JWT_SECRET!);
    
    req.user = decoded;
    next();
  } catch (error) {
    return res.status(401).json({ error: 'Invalid token' });
  }
};
```

---

## File Upload & CV Processing

### Multer Configuration

```typescript
// src/middleware/upload.middleware.ts
import multer from 'multer';
import path from 'path';
import fs from 'fs';

const uploadDir = path.join(__dirname, '../../uploads/cvs');

if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    cb(null, uploadDir);
  },
  filename: (req, file, cb) => {
    const uniqueSuffix = Date.now() + '-' + Math.round(Math.random() * 1E9);
    cb(null, `${uniqueSuffix}-${file.originalname}`);
  }
});

const fileFilter = (req: any, file: Express.Multer.File, cb: any) => {
  const allowedTypes = ['application/pdf', 'application/msword', 
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document'];
  
  if (allowedTypes.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new Error('Invalid file type. Only PDF and DOCX files are allowed.'));
  }
};

export const uploadCV = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 10 * 1024 * 1024 // 10MB
  }
});
```

### CV Analysis Service

```typescript
// src/services/cv-analysis.service.ts
import pdfParse from 'pdf-parse';
import fs from 'fs';
import path from 'path';

export class CVAnalysisService {
  async extractTextFromPDF(filePath: string): Promise<string> {
    const dataBuffer = fs.readFileSync(filePath);
    const data = await pdfParse(dataBuffer);
    return data.text;
  }

  async analyzeCV(cvText: string, jobDescription: string): Promise<{
    matchScore: number;
    skills: string[];
    experience: string;
    extractedData: any;
  }> {
    // Extract skills, experience, education, etc.
    const skills = this.extractSkills(cvText);
    const experience = this.extractExperience(cvText);
    
    // Calculate match score based on job requirements
    const matchScore = this.calculateMatchScore(
      cvText,
      jobDescription,
      skills
    );
    
    return {
      matchScore,
      skills,
      experience,
      extractedData: {
        text: cvText,
        skills,
        experience
      }
    };
  }

  private extractSkills(text: string): string[] {
    // Implement skill extraction logic
    // Can use NLP libraries or keyword matching
    const commonSkills = [
      'React', 'Node.js', 'TypeScript', 'Python', 'Java',
      'AWS', 'Docker', 'Kubernetes', 'MongoDB', 'PostgreSQL'
    ];
    
    return commonSkills.filter(skill => 
      text.toLowerCase().includes(skill.toLowerCase())
    );
  }

  private extractExperience(text: string): string {
    // Extract years of experience from CV
    const experienceRegex = /(\d+)\+?\s*(years?|yrs?)\s*(of\s*)?experience/i;
    const match = text.match(experienceRegex);
    return match ? `${match[1]} years` : 'Not specified';
  }

  private calculateMatchScore(
    cvText: string,
    jobDescription: string,
    skills: string[]
  ): number {
    // Simple scoring algorithm
    // Can be enhanced with ML/AI
    let score = 0;
    
    // Skill matching (40 points)
    const jobSkills = this.extractSkills(jobDescription);
    const matchedSkills = skills.filter(skill => 
      jobSkills.some(js => js.toLowerCase() === skill.toLowerCase())
    );
    score += (matchedSkills.length / jobSkills.length) * 40;
    
    // Keyword matching (30 points)
    const jobKeywords = jobDescription.toLowerCase().split(/\s+/);
    const cvKeywords = cvText.toLowerCase().split(/\s+/);
    const matchedKeywords = jobKeywords.filter(kw => cvKeywords.includes(kw));
    score += (matchedKeywords.length / jobKeywords.length) * 30;
    
    // Experience matching (30 points)
    // Add logic based on required vs actual experience
    
    return Math.round(Math.min(score, 100));
  }
}
```

---

## Environment Configuration

### .env.example

```env
# Server
NODE_ENV=development
PORT=3000
API_URL=http://localhost:3000/api

# Database
MONGODB_URI=mongodb://localhost:27017/cv_analyser
# Or for MongoDB Atlas:
# MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/cv_analyser?retryWrites=true&w=majority

# JWT
JWT_SECRET=your-super-secret-jwt-key-change-in-production
JWT_REFRESH_SECRET=your-super-secret-refresh-key-change-in-production
JWT_EXPIRES_IN=15m
JWT_REFRESH_EXPIRES_IN=7d

# File Upload
MAX_FILE_SIZE=10485760
UPLOAD_DIR=./uploads/cvs

# Redis (Optional)
REDIS_URL=redis://localhost:6379

# OpenAI (Optional - for advanced CV analysis)
OPENAI_API_KEY=your-openai-api-key

# CORS
CORS_ORIGIN=http://localhost:5174

# Logging
LOG_LEVEL=info
```

---

## Installation & Setup

### Step 1: Initialize Project

```bash
mkdir backend
cd backend
npm init -y
```

### Step 2: Install Dependencies

```bash
# Core dependencies
npm install express cors helmet dotenv
npm install jsonwebtoken bcrypt
npm install multer
npm install pdf-parse mammoth
npm install zod
npm install mongoose

# Development dependencies
npm install -D typescript @types/node @types/express @types/cors
npm install -D @types/jsonwebtoken @types/bcrypt @types/multer
npm install -D ts-node nodemon
npm install -D @types/pdf-parse @types/mongoose
```

### Step 3: Setup TypeScript

```json
// tsconfig.json
{
  "compilerOptions": {
    "target": "ES2020",
    "module": "commonjs",
    "lib": ["ES2020"],
    "outDir": "./dist",
    "rootDir": "./src",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "forceConsistentCasingInFileNames": true,
    "resolveJsonModule": true,
    "moduleResolution": "node",
    "declaration": true,
    "declarationMap": true,
    "sourceMap": true
  },
  "include": ["src/**/*"],
  "exclude": ["node_modules", "dist"]
}
```

### Step 4: Database Configuration

```typescript
// src/config/database.ts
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

### Step 5: Package.json Scripts

```json
{
  "scripts": {
    "dev": "nodemon --exec ts-node src/app.ts",
    "build": "tsc",
    "start": "node dist/app.js"
  }
}
```

---

## Implementation Details

### Main App File

```typescript
// src/app.ts
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import dotenv from 'dotenv';
import { connectDB } from './config/database';
import { errorHandler } from './middleware/error.middleware';

// Routes
import authRoutes from './routes/auth.routes';
import jobsRoutes from './routes/jobs.routes';
import cvsRoutes from './routes/cvs.routes';
import candidatesRoutes from './routes/candidates.routes';
import interviewsRoutes from './routes/interviews.routes';
import reportsRoutes from './routes/reports.routes';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(helmet());
app.use(cors({
  origin: process.env.CORS_ORIGIN || 'http://localhost:5174',
  credentials: true
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/jobs', jobsRoutes);
app.use('/api/cvs', cvsRoutes);
app.use('/api/candidates', candidatesRoutes);
app.use('/api/interviews', interviewsRoutes);
app.use('/api/reports', reportsRoutes);

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

// Error handling
app.use(errorHandler);

// Connect to MongoDB
connectDB();

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
```

### Example Controller

```typescript
// src/controllers/jobs.controller.ts
import { Request, Response } from 'express';
import { JobsService } from '../services/jobs.service';

const jobsService = new JobsService();

export const getJobs = async (req: Request, res: Response) => {
  try {
    const { status, search, page = 1, limit = 10 } = req.query;
    const jobs = await jobsService.getJobs({
      status: status as string,
      search: search as string,
      page: Number(page),
      limit: Number(limit),
      userId: req.user.userId
    });
    res.json(jobs);
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch jobs' });
  }
};

export const createJob = async (req: Request, res: Response) => {
  try {
    const job = await jobsService.createJob({
      ...req.body,
      userId: req.user.userId
    });
    res.status(201).json(job);
  } catch (error) {
    res.status(400).json({ error: 'Failed to create job' });
  }
};
```

### Example Service

```typescript
// src/services/jobs.service.ts
import Job, { IJob } from '../models/Job.model';

export class JobsService {
  async getJobs(filters: any) {
    const query: any = { userId: filters.userId };
    
    if (filters.status) {
      query.status = filters.status;
    }
    
    if (filters.search) {
      query.$or = [
        { title: { $regex: filters.search, $options: 'i' } },
        { company: { $regex: filters.search, $options: 'i' } }
      ];
    }
    
    const [jobs, total] = await Promise.all([
      Job.find(query)
        .skip((filters.page - 1) * filters.limit)
        .limit(filters.limit)
        .sort({ createdAt: -1 })
        .populate('userId', 'name email'),
      Job.countDocuments(query)
    ]);
    
    return {
      jobs,
      pagination: {
        page: filters.page,
        limit: filters.limit,
        total,
        pages: Math.ceil(total / filters.limit)
      }
    };
  }

  async createJob(data: any): Promise<IJob> {
    const job = new Job(data);
    return job.save();
  }

  async getJobById(id: string): Promise<IJob | null> {
    return Job.findById(id).populate('userId', 'name email');
  }

  async updateJob(id: string, data: any): Promise<IJob | null> {
    return Job.findByIdAndUpdate(id, data, { new: true, runValidators: true });
  }

  async deleteJob(id: string): Promise<IJob | null> {
    return Job.findByIdAndDelete(id);
  }
}
```

---

## Next Steps

1. **Set up the backend project** following the structure above
2. **Configure PostgreSQL database**
3. **Implement authentication endpoints**
4. **Implement file upload for CVs**
5. **Integrate CV analysis service**
6. **Add validation and error handling**
7. **Set up logging and monitoring**
8. **Add unit and integration tests**
9. **Deploy to production**

---

## MongoDB Connection Setup

### Local MongoDB

```typescript
// src/config/database.ts
import mongoose from 'mongoose';

export const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGODB_URI!);
    console.log(`MongoDB Connected: ${conn.connection.host}`);
    
    // Handle connection events
    mongoose.connection.on('error', (err) => {
      console.error('MongoDB connection error:', err);
    });
    
    mongoose.connection.on('disconnected', () => {
      console.log('MongoDB disconnected');
    });
  } catch (error) {
    console.error('Database connection error:', error);
    process.exit(1);
  }
};
```

### MongoDB Atlas (Cloud)

1. Create account at [MongoDB Atlas](https://www.mongodb.com/cloud/atlas)
2. Create a cluster
3. Get connection string
4. Update `.env` with Atlas connection string:
```env
MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/cv_analyser?retryWrites=true&w=majority
```

## Additional Resources

- [Express.js Documentation](https://expressjs.com/)
- [Mongoose Documentation](https://mongoosejs.com/docs/)
- [MongoDB Documentation](https://docs.mongodb.com/)
- [JWT Best Practices](https://datatracker.ietf.org/doc/html/rfc8725)
- [Node.js Security Best Practices](https://nodejs.org/en/docs/guides/security/)

