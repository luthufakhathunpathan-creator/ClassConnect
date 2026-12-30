import type {
  AssessmentQuestion,
  CommonDoubtReport,
  DifficultyLevel,
  StudyTaskRecord,
  UnderstandingAnalysis,
} from '../types';

async function postJson<T>(url: string, body: unknown): Promise<T> {
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const message = typeof data?.error === 'string' ? data.error : `Request failed (${res.status})`;
    throw new Error(message);
  }
  return data as T;
}

export async function generateAssessmentApi(params: {
  subject: string;
  topic: string;
  level: DifficultyLevel;
  goal: string;
  questionCount?: number;
}): Promise<{ questions: AssessmentQuestion[]; provenance: 'ai' }> {
  return postJson('/api/ai/generate-assessment', params);
}

export async function analyzeUnderstandingApi(params: {
  subject: string;
  topic: string;
  level: DifficultyLevel;
  questions: AssessmentQuestion[];
  answers: Record<string, string>;
}): Promise<UnderstandingAnalysis> {
  return postJson('/api/ai/analyze-understanding', params);
}

export async function askStudyAssistantApi(params: {
  mode: 'explain' | 'practice' | 'wrong_answer' | 'summarize' | 'step_by_step' | 'revise';
  subject: string;
  prompt: string;
  history?: { role: 'user' | 'assistant'; content: string }[];
}): Promise<{ reply: string; provenance: 'ai' }> {
  return postJson('/api/ai/doubt-assistant', params);
}

export async function runCommonDoubtIntelligenceApi(params: {
  classroomId: string;
  classroomName: string;
  topicFocus: string;
  classroomSize: number;
  submissions: { kind: 'answer' | 'doubt'; topic: string; content: string; isAnonymous?: boolean }[];
}): Promise<Omit<CommonDoubtReport, 'id' | 'classroomId'>> {
  return postJson('/api/ai/common-doubt-intelligence', params);
}

export async function generateStudyPlanApi(params: {
  subject: string;
  goal: string;
  weakTopics: string[];
}): Promise<{ tasks: Omit<StudyTaskRecord, 'id' | 'completed'>[]; provenance: 'ai' }> {
  return postJson('/api/ai/study-plan', params);
}
