> **PROPOSAL / PLANNING DOCUMENT. Not a description of what is built or measured.** Capacity, cost, timeline and user-count figures below are estimates written during planning. No load test or benchmark exists in this repository to support them. See the root README "Limitations and next steps" for what is actually implemented.

---

# AI-Driven Education Platform Architecture

## Textual Architectural Diagrams

### Current Architecture (MVP)

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   React Frontend│    │  NestJS Backend │    │   PostgreSQL    │
│   (Vite + TS)   │◄──►│   (API Gateway) │◄──►│   (Prisma ORM)  │
│                 │    │                 │    │                 │
│ - Zustand State │    │ - AI Tutor Agent│    │ - User/Course   │
│ - PWA Support   │    │ - Quiz Engine   │    │ - Quiz Data     │
│ - Offline Sync  │    │ - Socket.io     │    │ - AI Cache      │
└─────────────────┘    └─────────────────┘    └─────────────────┘
         │                       │                       │
         ▼                       ▼                       ▼
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   Gemini AI     │    │   Docker Compose│    │   pgvector      │
│   (LLM Service) │    │   (Deployment)  │    │   (RAG Store)   │
│                 │    │                 │    │                 │
│ - Live API      │    │ - Multi-service │    │ - Embeddings    │
│ - Multimodal    │    │ - Scaling       │    │ - Similarity    │
└─────────────────┘    └─────────────────┘    └─────────────────┘
```

### Proposed Agent-Based Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    Agent Orchestrator                       │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐          │
│  │  Planner    │  │ Explainer   │  │ Assessor    │          │
│  │ Agent       │  │ Agent       │  │ Agent       │          │
│  │             │  │             │  │             │          │
│  │ - Curriculum │  │ - Concepts  │  │ - Quizzes   │          │
│  │ - Sequencing │  │ - Visuals   │  │ - Feedback  │          │
│  └─────────────┘  └─────────────┘  └─────────────┘          │
└─────────────────────┼───────────────────────────────────────┘
                      │
                      ▼
┌─────────────────────────────────────────────────────────────┐
│                 Prompt Management System                    │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐          │
│  │ Versioning  │  │ Evaluation │  │ Safety      │          │
│  │ (SemVer)    │  │ (Metrics)   │  │ (Guards)     │          │
│  └─────────────┘  └─────────────┘  └─────────────┘          │
└─────────────────────────────────────────────────────────────┘
                      │
                      ▼
┌─────────────────────────────────────────────────────────────┐
│                 AI Service Layer                            │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐          │
│  │  Gemini     │  │  GPT-4     │  │  Local      │          │
│  │  (Primary)  │  │  (Fallback) │  │  (Offline)  │          │
│  └─────────────┘  └─────────────┘  └─────────────┘          │
└─────────────────────────────────────────────────────────────┘
```

### Scalable Backend Patterns

```
┌─────────────────────────────────────────────────────────────┐
│                 Backend for Frontend (BFF)                  │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐          │
│  │  Student    │  │  Teacher    │  │  Parent     │          │
│  │  BFF API    │  │  BFF API    │  │  BFF API    │          │
│  └─────────────┘  └─────────────┘  └─────────────┘          │
└─────────────────────┼───────────────────────────────────────┘
                      │
                      ▼
┌─────────────────────────────────────────────────────────────┐
│               Event-Driven Architecture                     │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐          │
│  │  Kafka/     │  │  AI Service │  │  Quiz       │          │
│  │  Event Bus  │  │  Events     │  │  Events     │          │
│  └─────────────┘  └─────────────┘  └─────────────┘          │
└─────────────────────┼───────────────────────────────────────┘
                      │
                      ▼
┌─────────────────────────────────────────────────────────────┐
│               Streaming Response Pattern                    │
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────┐          │
│  │  SSE/Web-   │  │  Incremental│  │  Real-time  │          │
│  │  Socket     │  │  Updates    │  │  Feedback   │          │
│  └─────────────┘  └─────────────┘  └─────────────┘          │
└─────────────────────────────────────────────────────────────┘
```

## Concrete Implementation Recommendations

### 1. Agent-Based AI Architecture

- **Planner Agent**: Uses curriculum data to create adaptive learning paths
- **Explainer Agent**: Provides step-by-step breakdowns with visual aids
- **Assessor Agent**: Generates targeted questions and evaluates responses
- **Orchestrator**: Routes between agents based on student progress and context

**Implementation**:

```typescript
// Agent interface and orchestration
interface IAgent {
  execute(context: AgentContext): Promise<AgentResponse>;
}

class AgentOrchestrator {
  processMessage(context: AgentContext): Promise<AgentResponse> {
    // Route to appropriate agent
  }
}
```

### 2. Prompt Management System

- **Versioning**: Semantic versioning with Git-like history
- **Evaluation**: Automated A/B testing and metric collection
- **Safety**: Input validation, output filtering, ethical guardrails

**Implementation**:

```typescript
class PromptManager {
  createPrompt(prompt: Prompt): void {
    // Version and store prompts
  }
  evaluatePrompt(result: EvaluationResult): void {
    // Track performance metrics
  }
  checkSafety(prompt: Prompt): boolean {
    // Validate against safety rules
  }
}
```

### 3. Scalable Backend Patterns

- **BFF Pattern**: Separate APIs for different user roles
- **Event-Driven**: Async processing for AI generation and assessments
- **Streaming**: Real-time responses for better UX

### 4. Security Enhancements

- **Prompt Injection**: Parameterized prompts, input sanitization
- **Data Leakage**: Encryption, access controls, audit logs
- **Abuse Prevention**: Rate limiting, anomaly detection

### 5. State Management for AI Flows

- **Reducer Pattern**: Complex AI conversation state
- **Context API**: Global AI session management
- **Zustand Slices**: Modular state for different AI features

## Trade-off Analysis

### Gemini vs GPT-Class Models

| Aspect       | Gemini           | GPT-4        | Recommendation        |
| ------------ | ---------------- | ------------ | --------------------- |
| Multimodal   | Excellent        | Good         | Gemini for visuals    |
| Text Quality | Good             | Excellent    | GPT for complex text  |
| Cost         | Lower            | Higher       | Gemini for efficiency |
| Integration  | Google ecosystem | OpenAI API   | Gemini for simplicity |
| Safety       | Strong built-in  | Configurable | Both acceptable       |

**Trade-off**: Gemini excels in educational visuals/math, GPT in nuanced explanations. Hybrid approach recommended.

### Architecture Choices

- **Monolithic vs Microservices**: Microservices for scaling to 1M users, but increases complexity
- **Event-Driven vs Request-Response**: Event-driven for AI processing, but requires more infrastructure
- **Agent-Based vs Single AI**: Agent-based improves modularity, but adds orchestration overhead

## Roadmap from MVP to Enterprise

### Phase 1: Enhanced MVP (3-6 months)

- Implement prompt versioning and basic evaluation
- Add Planner and Explainer agents
- Introduce BFF pattern for role-specific APIs
- Security hardening with input validation

### Phase 2: Scaling to 10K Users (6-12 months)

- Full agent orchestration system
- Event-driven backend with Kafka
- Streaming responses for AI tutor
- Advanced prompt evaluation and A/B testing

### Phase 3: Enterprise Features (1-2 years)

- Multi-model support (Gemini + GPT hybrid)
- Advanced analytics and personalization
- Global deployment with CDN
- Compliance (GDPR, accessibility)

### Phase 4: 1M+ Users (2-5 years)

- Auto-scaling infrastructure
- Advanced AI features (predictive learning paths)
- Internationalization and localization
- Research partnerships for AI advancement

## References to Real-World Systems

### Duolingo

- **AI Features**: Spaced repetition algorithm, personalized difficulty adjustment
- **Architecture**: Microservices with event-driven user progress tracking
- **Scaling**: Handles 500M+ users with global CDN and regional databases
- **Lessons**: Focus on gamification, consistent daily engagement

### Khan Academy

- **AI Features**: Khanmigo AI tutor with step-by-step explanations
- **Architecture**: Monolithic Django backend with React frontend
- **Scaling**: 100M+ monthly users, focus on free access and analytics
- **Lessons**: Emphasis on visual learning, comprehensive progress tracking

### Coursera AI

- **AI Features**: Personalized course recommendations, automated grading
- **Architecture**: Microservices with AI services separated
- **Scaling**: Enterprise-grade with multi-tenant architecture
- **Lessons**: Strong focus on B2B enterprise features, certification validation

### Key Takeaways

- **Modular AI**: Separate AI concerns from core business logic
- **User-Centric**: Focus on accessibility and engagement
- **Scalable Data**: Event-driven architectures for analytics
- **Safety First**: Comprehensive guardrails for educational AI
- **Hybrid Models**: Combine strengths of different AI providers
