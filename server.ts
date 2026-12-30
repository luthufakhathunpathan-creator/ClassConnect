import 'dotenv/config';
import express, { Request, Response, NextFunction } from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import { z } from 'zod';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

app.use(express.json({ limit: '1mb' }));

// Simple in-memory rate limiter for AI routes
const requestCounts = new Map<string, { count: number; resetAt: number }>();
const RATE_LIMIT_WINDOW_MS = 60_000;
const RATE_LIMIT_MAX = 30;

function rateLimit(req: Request, res: Response, next: NextFunction) {
  const key = req.ip || 'unknown';
  const now = Date.now();
  const entry = requestCounts.get(key);
  if (!entry || now > entry.resetAt) {
    requestCounts.set(key, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS });
    return next();
  }
  if (entry.count >= RATE_LIMIT_MAX) {
    return res.status(429).json({ error: 'Too many AI requests. Please wait a moment and try again.' });
  }
  entry.count += 1;
  return next();
}

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in environment secrets.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function mapAiError(error: unknown): { status: number; message: string } {
  const msg = error instanceof Error ? error.message : String(error);
  if (msg.includes('GEMINI_API_KEY is not configured')) {
    return { status: 503, message: 'Gemini AI is not configured on the server. Add GEMINI_API_KEY in Settings > Secrets.' };
  }
  if (msg.includes('API_KEY_INVALID') || msg.includes('PERMISSION_DENIED') || msg.includes('403')) {
    return { status: 502, message: 'Gemini API key was rejected. Please verify your key in Settings > Secrets.' };
  }
  if (msg.includes('RESOURCE_EXHAUSTED') || msg.includes('429')) {
    return { status: 429, message: 'AI quota limit reached. Please retry shortly or check Settings > Secrets.' };
  }
  return { status: 500, message: 'Unable to complete AI analysis right now. Please try again.' };
}

function safeParseJson<T>(raw: string | undefined, fallbackHint: string): T {
  if (!raw) throw new Error(`Empty response while generating ${fallbackHint}`);
  const trimmed = raw.trim().replace(/^```json\s*/i, '').replace(/```$/, '').trim();
  return JSON.parse(trimmed) as T;
}

// Health check
app.get('/api/health', (_req: Request, res: Response) => {
  res.json({ ok: true, aiConfigured: Boolean(process.env.GEMINI_API_KEY) });
});

// 1. Generate Topic-Based Understanding Assessment
const generateAssessmentSchema = z.object({
  subject: z.string().min(1).max(100),
  topic: z.string().min(1).max(160),
  level: z.enum(['Foundation', 'Intermediate', 'Advanced']),
  goal: z.string().max(400).optional().default('Deep conceptual clarity'),
  questionCount: z.number().int().min(3).max(6).optional().default(4),
});

app.post('/api/ai/generate-assessment', rateLimit, async (req: Request, res: Response) => {
  const parsed = generateAssessmentSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid assessment request.', details: parsed.error.flatten() });
  }
  const { subject, topic, level, goal, questionCount } = parsed.data;

  try {
    const ai = getGeminiClient();
    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      store: false,
      system_instruction:
        'You are an expert educational assessment designer for ClassConnect. Design assessments that evaluate genuine conceptual understanding and reasoning, NOT rote memorization. Mix MCQ, short-answer, and conceptual explanation questions across progressive difficulty. Every question must explicitly name the concept tested and the common misconception it surfaces.',
      input: `Create a ${questionCount}-question understanding assessment.
Subject: ${subject}
Topic: ${topic}
Level: ${level}
Learner goal: ${goal}

Include at least 2 MCQ questions (with exactly 4 plausible options where distractors reflect real misconceptions), 1 short-answer question, and 1 conceptual explanation question.`,
      generation_config: { thinking_level: 'low' },
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            questions: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  id: { type: 'string' },
                  type: { type: 'string', enum: ['mcq', 'short', 'conceptual'] },
                  difficulty: { type: 'string', enum: ['Foundation', 'Intermediate', 'Advanced'] },
                  prompt: { type: 'string' },
                  options: { type: 'array', items: { type: 'string' } },
                  correctAnswer: { type: 'string' },
                  conceptTested: { type: 'string' },
                  commonMisconceptionTrap: { type: 'string' },
                },
                required: ['id', 'type', 'difficulty', 'prompt', 'correctAnswer', 'conceptTested', 'commonMisconceptionTrap'],
              },
            },
          },
          required: ['questions'],
        },
      },
    });

    const data = safeParseJson<{ questions: unknown[] }>(interaction.output_text, 'assessment');
    return res.json({ questions: data.questions, provenance: 'ai' });
  } catch (error) {
    const mapped = mapAiError(error);
    return res.status(mapped.status).json({ error: mapped.message });
  }
});

// 2. Analyze Understanding & Generate Personalized Feedback
const analyzeSchema = z.object({
  subject: z.string().min(1).max(100),
  topic: z.string().min(1).max(160),
  level: z.enum(['Foundation', 'Intermediate', 'Advanced']),
  questions: z.array(
    z.object({
      id: z.string().max(60),
      type: z.enum(['mcq', 'short', 'conceptual']),
      prompt: z.string().max(1000),
      correctAnswer: z.string().max(800),
      conceptTested: z.string().max(240),
      commonMisconceptionTrap: z.string().max(400),
    })
  ).min(1).max(10),
  answers: z.record(z.string(), z.string().max(2000)),
});

app.post('/api/ai/analyze-understanding', rateLimit, async (req: Request, res: Response) => {
  const parsed = analyzeSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid submission data for analysis.' });
  }
  const { subject, topic, level, questions, answers } = parsed.data;

  try {
    const ai = getGeminiClient();
    const qaSummary = questions.map((q, idx) => ({
      number: idx + 1,
      questionId: q.id,
      type: q.type,
      conceptTested: q.conceptTested,
      prompt: q.prompt,
      referenceAnswer: q.correctAnswer,
      misconceptionTrap: q.commonMisconceptionTrap,
      learnerResponse: answers[q.id] || '(no answer provided)',
    }));

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      store: false,
      system_instruction:
        'You are a supportive, diagnostically sharp learning mentor for ClassConnect. Evaluate conceptual understanding carefully—never label a learner permanently based on one assessment. Frame estimatedLevel as a current snapshot with evidence (e.g., "Developing conceptual grasp on this check"). Explain clearly WHY mistakes occurred, highlight what was understood, pinpoint specific misconceptions, and recommend practical next activities.',
      input: `Analyze this learner's understanding assessment.
Subject: ${subject}
Topic: ${topic}
Target Level: ${level}

Responses:
${JSON.stringify(qaSummary, null, 2)}`,
      generation_config: { thinking_level: 'low' },
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            estimatedLevel: { type: 'string' },
            levelCaveat: { type: 'string' },
            understandingScore: { type: 'number' },
            summary: { type: 'string' },
            strengths: { type: 'array', items: { type: 'string' } },
            misunderstandings: { type: 'array', items: { type: 'string' } },
            repeatedMistakes: { type: 'array', items: { type: 'string' } },
            recommendedRevisionTopics: { type: 'array', items: { type: 'string' } },
            suggestedNextActivities: { type: 'array', items: { type: 'string' } },
            questionBreakdown: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  questionId: { type: 'string' },
                  prompt: { type: 'string' },
                  userAnswer: { type: 'string' },
                  isCorrect: { type: 'boolean' },
                  understandingStatus: { type: 'string', enum: ['understood', 'partial', 'misconception'] },
                  conceptTested: { type: 'string' },
                  explanation: { type: 'string' },
                  misconceptionIdentified: { type: 'string' },
                },
                required: ['questionId', 'prompt', 'userAnswer', 'isCorrect', 'understandingStatus', 'conceptTested', 'explanation'],
              },
            },
          },
          required: [
            'estimatedLevel',
            'levelCaveat',
            'understandingScore',
            'summary',
            'strengths',
            'misunderstandings',
            'repeatedMistakes',
            'recommendedRevisionTopics',
            'suggestedNextActivities',
            'questionBreakdown',
          ],
        },
      },
    });

    const data = safeParseJson<Record<string, unknown>>(interaction.output_text, 'understanding analysis');
    return res.json({ ...data, provenance: 'ai' });
  } catch (error) {
    const mapped = mapAiError(error);
    return res.status(mapped.status).json({ error: mapped.message });
  }
});

// 3. AI Study Assistant & Personal Doubt Explainer
const assistantSchema = z.object({
  mode: z.enum(['explain', 'practice', 'wrong_answer', 'summarize', 'step_by_step', 'revise']),
  subject: z.string().max(100).optional().default('General'),
  prompt: z.string().min(1).max(4000),
  history: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        content: z.string().max(2000),
      })
    )
    .max(8)
    .optional()
    .default([]),
});

const MODE_INSTRUCTIONS: Record<string, string> = {
  explain: 'Explain the concept simply with an intuitive real-world analogy, core principle, and one quick self-check question.',
  practice: 'Generate 3 targeted conceptual practice questions (easy, medium, challenging) with brief hints tucked at the end.',
  wrong_answer: 'Diagnose why the given wrong answer feels plausible, reveal the underlying misconception, and guide the learner to the correct reasoning.',
  summarize: 'Produce a crisp, structured study summary with key takeaways, core relationships, and common pitfalls.',
  step_by_step: 'Walk through the problem or concept step by step, explaining the reasoning behind every transition.',
  revise: 'Recommend a focused 3-step revision plan targeting the weakest sub-concepts with concrete active-recall tasks.',
};

app.post('/api/ai/doubt-assistant', rateLimit, async (req: Request, res: Response) => {
  const parsed = assistantSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Please enter a valid question or study material.' });
  }
  const { mode, subject, prompt, history } = parsed.data;

  try {
    const ai = getGeminiClient();
    const transcript = history
      .map((m) => `${m.role === 'user' ? 'Learner' : 'Tutor'}: ${m.content}`)
      .join('\n');

    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      store: false,
      system_instruction: `You are the ClassConnect AI Study Assistant. Subject focus: ${subject}. Mode directive: ${MODE_INSTRUCTIONS[mode]} Write in clean, encouraging, concise plain language. Use short headings and bullet points (no HTML). Keep responses under 450 words so learners stay focused.`,
      input: transcript ? `Recent context:\n${transcript}\n\nLearner now asks:\n${prompt}` : prompt,
      generation_config: { thinking_level: 'low' },
    });

    return res.json({ reply: interaction.output_text || 'I could not generate an explanation. Please try rephrasing.', provenance: 'ai' });
  } catch (error) {
    const mapped = mapAiError(error);
    return res.status(mapped.status).json({ error: mapped.message });
  }
});

// 4. Flagship: AI Common Doubt Intelligence for Teachers
const doubtIntelSchema = z.object({
  classroomName: z.string().min(1).max(140),
  topicFocus: z.string().min(1).max(160),
  classroomSize: z.number().int().min(1).max(1000),
  submissions: z.array(
    z.object({
      kind: z.enum(['answer', 'doubt']),
      topic: z.string().max(160),
      content: z.string().max(1500),
      isAnonymous: z.boolean().optional(),
    })
  ).min(1).max(60),
});

app.post('/api/ai/common-doubt-intelligence', rateLimit, async (req: Request, res: Response) => {
  const parsed = doubtIntelSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Provide at least one student answer or doubt to analyze.' });
  }
  const { classroomName, topicFocus, classroomSize, submissions } = parsed.data;

  try {
    const ai = getGeminiClient();
    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      store: false,
      system_instruction:
        'You are the ClassConnect Common Doubt Intelligence engine for teachers. Your job is NOT to rank students or only compute scores—explain WHY students are struggling. Group similar doubts, detect recurring incorrect reasoning, estimate topic-wise student understanding counts aligned with the classroom size, surface high-urgency misconceptions, and deliver concrete teaching improvements and targeted revision questions.',
      input: `Analyze classroom submissions and produce a visual teacher intelligence report.
Classroom: ${classroomName}
Topic focus: ${topicFocus}
Classroom size: ${classroomSize} students
Submitted items (${submissions.length} total):
${JSON.stringify(submissions, null, 2)}`,
      generation_config: { thinking_level: 'low' },
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            teacherSummary: { type: 'string' },
            topicBreakdown: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  topic: { type: 'string' },
                  understood: { type: 'number' },
                  needsExplanation: { type: 'number' },
                  misconception: { type: 'number' },
                },
                required: ['topic', 'understood', 'needsExplanation', 'misconception'],
              },
            },
            doubtClusters: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  clusterTitle: { type: 'string' },
                  studentCount: { type: 'number' },
                  misconception: { type: 'string' },
                  repeatedIncorrectReasoning: { type: 'string' },
                  exampleStudentDoubt: { type: 'string' },
                  urgency: { type: 'string', enum: ['high', 'medium', 'low'] },
                },
                required: ['clusterTitle', 'studentCount', 'misconception', 'repeatedIncorrectReasoning', 'exampleStudentDoubt', 'urgency'],
              },
            },
            questionResults: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  label: { type: 'string' },
                  concept: { type: 'string' },
                  accuracyPercent: { type: 'number' },
                  mostCommonWrongAnswer: { type: 'string' },
                },
                required: ['label', 'concept', 'accuracyPercent', 'mostCommonWrongAnswer'],
              },
            },
            teachingImprovements: { type: 'array', items: { type: 'string' } },
            suggestedRevisionQuestions: { type: 'array', items: { type: 'string' } },
          },
          required: ['teacherSummary', 'topicBreakdown', 'doubtClusters', 'questionResults', 'teachingImprovements', 'suggestedRevisionQuestions'],
        },
      },
    });

    const data = safeParseJson<Record<string, unknown>>(interaction.output_text, 'common doubt report');
    return res.json({
      ...data,
      classroomName,
      topicFocus,
      classroomSize,
      participatingStudents: Math.min(classroomSize, submissions.length),
      provenance: 'ai',
      generatedAt: new Date().toISOString(),
    });
  } catch (error) {
    const mapped = mapAiError(error);
    return res.status(mapped.status).json({ error: mapped.message });
  }
});

// 5. Generate Focused Study Plan Tasks
const studyPlanSchema = z.object({
  goal: z.string().min(1).max(400),
  weakTopics: z.array(z.string().max(120)).max(6).optional().default([]),
  subject: z.string().min(1).max(100),
});

app.post('/api/ai/study-plan', rateLimit, async (req: Request, res: Response) => {
  const parsed = studyPlanSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid study plan request.' });
  }
  const { goal, weakTopics, subject } = parsed.data;

  try {
    const ai = getGeminiClient();
    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      store: false,
      system_instruction: 'Generate 4 realistic, actionable study tasks for the upcoming week focused on active recall and fixing misconceptions.',
      input: `Subject: ${subject}\nGoal: ${goal}\nAreas needing review: ${weakTopics.join(', ') || 'Core foundations'}`,
      generation_config: { thinking_level: 'low' },
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            tasks: {
              type: 'array',
              items: {
                type: 'object',
                properties: {
                  title: { type: 'string' },
                  subject: { type: 'string' },
                  dueDate: { type: 'string' },
                  durationMinutes: { type: 'number' },
                },
                required: ['title', 'subject', 'dueDate', 'durationMinutes'],
              },
            },
          },
          required: ['tasks'],
        },
      },
    });
    const data = safeParseJson<{ tasks: unknown[] }>(interaction.output_text, 'study plan');
    return res.json({ tasks: data.tasks, provenance: 'ai' });
  } catch (error) {
    const mapped = mapAiError(error);
    return res.status(mapped.status).json({ error: mapped.message });
  }
});

async function startServer() {
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    const indexPath = path.join(distPath, 'index.html');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      if (fs.existsSync(indexPath)) {
        res.sendFile(indexPath);
      } else {
        res.status(404).send('Production build not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ClassConnect server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start ClassConnect server:', err);
  process.exit(1);
});
