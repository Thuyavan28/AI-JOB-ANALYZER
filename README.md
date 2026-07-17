# 🧠 AI-JOB-ANALYZER

An advanced, end-to-end AI platform designed to decode the black box of Applicant Tracking Systems (ATS). It goes beyond simple keyword matching by using large language models (Gemini) to perform semantic analysis, predict company readiness, generate personalized learning roadmaps, and conduct mock interviews to verify your skills.

## ✨ Key Features

### 1. 🔍 Semantic ATS Engine
Unlike traditional ATS scanners that just look for exact keywords, our engine understands context. If a job requires `JavaScript` and your resume lists `ReactJS`, the AI understands the dependency and gives you credit. It provides:
- **Match Score**: A highly accurate compatibility percentage.
- **Hidden Skills Detector**: Uncovers skills you implicitly possess but forgot to list.

### 2. 📅 AI Career Roadmap & Dependency Tree
If you lack critical skills for a job, the platform builds a personalized **30-Day Learning Plan**:
- Estimates time required to learn each missing skill.
- Organizes skills into a **Skill Dependency Tree** (e.g., learn JavaScript before React).
- Directs you to free, high-quality learning resources.

### 3. 🎯 Future Match Score Simulator
An interactive simulator that lets you toggle missing skills on and off. See exactly how your ATS score will increase as you complete items on your learning roadmap.

### 4. 🏢 Company Readiness
Evaluates your profile against the hiring standards of top tech tiers:
- **FAANG / Big Tech** (Google, Amazon, Microsoft)
- **Product Companies** (Zoho, Freshworks)
- **Service Companies** (TCS, Infosys, Wipro)
Suggests specific projects and interview topics tailored to each tier.

### 5. 🛡️ AI Skill Verification (Mock Interviews)
Once you finish learning a skill from your roadmap, you must prove it:
- The system generates **10 highly-specific interview questions** (conceptual, debugging, scenario-based) tailored to the exact Job Description you applied for.
- An AI interviewer evaluates your typed answers and grades you out of 100%.
- Pass the interview (>70%) to get the skill marked as **Verified**.

## 🚀 Tech Stack

- **Frontend**: React, Vite, React Router, Recharts, Lucide Icons
- **Styling**: Vanilla CSS with modern Glassmorphism aesthetics
- **Backend**: Node.js, Express
- **Database**: Supabase (PostgreSQL)
- **AI Integration**: Google Gemini API (via OpenRouter)

## 🛠️ Getting Started

### Prerequisites
- Node.js (v16+)
- Supabase Account
- OpenRouter API Keys (for Gemini models)

### Installation

1. **Clone the repository**
   ```bash
   git clone https://github.com/Thuyavan28/AI-JOB-ANALYZER.git
   cd AI-JOB-ANALYZER
   ```

2. **Setup the Database**
   - Create a new project in Supabase.
   - Run the SQL scripts found in the `supabase/migrations/` folder in your Supabase SQL editor.

3. **Backend Setup**
   ```bash
   cd server
   npm install
   ```
   Create a `.env` file in the `server` directory:
   ```env
   PORT=5000
   SUPABASE_URL=your_supabase_url
   SUPABASE_SERVICE_ROLE_KEY=your_service_role_key
   OPENROUTER_API_KEY_1=your_key
   OPENROUTER_API_KEY_2=your_key
   ```
   Start the backend:
   ```bash
   npm run dev
   ```

4. **Frontend Setup**
   ```bash
   cd ../client
   npm install
   ```
   Create a `.env` file in the `client` directory:
   ```env
   VITE_SUPABASE_URL=your_supabase_url
   VITE_SUPABASE_ANON_KEY=your_anon_key
   ```
   Start the frontend:
   ```bash
   npm run dev
   ```

## 📁 Folder Structure

```text
AI-JOB-ANALYZER/
├── client/                     # React Frontend
│   ├── src/
│   │   ├── components/         # Reusable UI components & layouts
│   │   ├── lib/                # API and Supabase clients
│   │   ├── pages/              # Main application views (Dashboard, Analyzer, etc.)
│   │   ├── store/              # Zustand state management
│   │   ├── App.jsx             # React Router configuration
│   │   └── index.css           # Global CSS and custom design tokens
│   └── package.json
├── server/                     # Node.js Express Backend
│   ├── src/
│   │   ├── config/             # Environment & Supabase config
│   │   ├── controllers/        # Request handlers for routes
│   │   ├── middleware/         # Auth and rate-limiting middleware
│   │   ├── routes/             # API route definitions
│   │   └── services/           # Core AI & Business logic (Gemini integration)
│   └── package.json
└── supabase/
    └── migrations/             # SQL schema files for PostgreSQL
```

## 📸 Outputs & App Flow

1. **Dashboard**
   - **Output**: A unified control center showing your overall ATS match score across recent analyses, your active learning roadmap items, and the number of verified skills you've achieved.

2. **Job Analyzer**
   - **Output**: Takes your resume and a target job description, parses them, and returns an initial score based on exact keywords, soft skills, and experience match.

3. **Resume Intelligence Page**
   - **Output 1 (Hidden Skills)**: Displays skills the AI inferred you have based on your resume (e.g., inferring "JavaScript" from "React").
   - **Output 2 (Score Simulator)**: An interactive widget allowing you to toggle missing skills to see how they would mathematically improve your final ATS score.
   - **Output 3 (Company Readiness)**: A breakdown of your readiness for FAANG, Product, or Service companies, outlining specific projects and interview topics you need to work on.

4. **Learning Roadmap Page**
   - **Output 1 (Timeline)**: A beautiful 30-day chronological plan, dividing your missing skills into weeks and estimating hours required for each.
   - **Output 2 (Dependency Tree)**: Visually maps out which skills unlock other skills (e.g., learn Python before Django).
   - **Action**: You can mark skills as "In Progress" or "Complete".

5. **Mock Interviews Page**
   - **Output 1 (Test Generation)**: Generates 10 customized questions dynamically using the Job Description and your Experience Level.
   - **Output 2 (Evaluation)**: Analyzes your typed answers for technical correctness, concept clarity, and relevance, providing a detailed AI critique and a final score out of 100%. Pass to earn a "Verified Skill" badge!

---
*Built with ❤️ to help candidates beat the ATS and land their dream jobs.*
