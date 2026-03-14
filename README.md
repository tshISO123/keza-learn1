
# Keza Learn - AI Educational Ecosystem

**Keza Learn** is an offline-first, AI-powered Progressive Web App (PWA) designed to democratize high-quality education in South Africa. It bridges the gap between Students, Teachers, Parents, and Headmasters using advanced Generative AI and real-time collaboration tools.

## 🌟 Key Features

### 1. Thandi AI Tutor (Multimodal)
- **Conversational RAG**: Uses vector search to retrieve curriculum-specific context for accurate answers.
- **Voice Mode**: Real-time, low-latency voice interaction using **Gemini Live API**.
- **Visual Explanations**: Generates dynamic graphs and geometric animations on the Smart Board.

### 2. Collaborative Learning
- **Study Groups**: Real-time peer-to-peer whiteboarding and chat via WebSockets.
- **Live Classroom**: Teachers can broadcast lesson content to student devices instantly.

### 3. Offline-First Architecture
- **SyncManager**: Queues actions (grades, notes, progress) in IndexedDB when offline.
- **Resilience**: Automatically reconciles data with the backend when connectivity is restored.
- **Edge Caching**: Curriculums and assets are cached for zero-latency access.

### 4. Role-Specific Dashboards
- **Student**: Gamified mastery tracking, Intuition Lab (Visual simulations), and Graphing Tutor.
- **Teacher**: AI Lesson Planner, Automated Assessment Grading, and Class Heatmaps.
- **Headmaster**: School-wide analytics, Risk Monitoring, and AI Executive Reports.
- **Parent**: Home study plans and child progress oversight.

## 🛠 Technical Stack

### Frontend
- **Framework**: React 18 + Vite
- **State Management**: Zustand (Multi-store architecture)
- **Styling**: Tailwind CSS + Custom Design System
- **Animation**: Framer Motion
- **Math Rendering**: KaTeX + Custom Canvas Engine

### Backend
- **Framework**: NestJS
- **Database**: PostgreSQL (Prisma ORM)
- **Vector Store**: pgvector (for RAG)
- **Real-time**: Socket.io
- **AI Integration**: Google GenAI SDK (`@google/genai`)

## 🚀 Getting Started

### Prerequisites
- Node.js 18+
- PostgreSQL Database
- Google Gemini API Key

### Installation

1. **Clone and Install**
   ```bash
   git clone https://github.com/your-org/keza-learn.git
   npm install
   ```

2. **Environment Setup**
   Create a `.env` file:
   ```env
   API_KEY=your_gemini_api_key
   DATABASE_URL=postgresql://user:pass@localhost:5432/kezadb
   ```

3. **Run Development Server**
   ```bash
   npm run dev
   ```

## 🧠 Architecture Highlights

- **Service-Store-Executor Pattern**: Decouples UI from Logic.
- **Defensive AI**: JSON validation layers (`safeAiParse`) prevent LLM hallucinations from crashing the UI.
- **Concurrency Safety**: Serialized write queues for Vector Store and Sync logic.

---
*Built for the Google Gemini Developer Competition.*
