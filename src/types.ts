export type UserRole = 'student' | 'teacher' | 'independent';

export type Provenance = 'ai' | 'sample' | 'user';

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  role: UserRole;
  subjects: string[];
  learningGoals: string;
  isDemo?: boolean;
  createdAt: string;
}

export type QuestionType = 'mcq' | 'short' | 'conceptual';
export type DifficultyLevel = 'Foundation' | 'Intermediate' | 'Advanced';

export interface AssessmentQuestion {
  id: string;
  type: QuestionType;
  difficulty: DifficultyLevel;
  prompt: string;
  options?: string[];
  correctAnswer: string;
  conceptTested: string;
  commonMisconceptionTrap: string;
  rubricKeywords?: string[];
}

export interface QuestionEvaluation {
  questionId: string;
  prompt: string;
  userAnswer: string;
  isCorrect: boolean;
  understandingStatus: 'understood' | 'partial' | 'misconception';
  conceptTested: string;
  explanation: string;
  misconceptionIdentified?: string;
}

export interface UnderstandingAnalysis {
  estimatedLevel: string;
  levelCaveat: string;
  understandingScore: number;
  strengths: string[];
  misunderstandings: string[];
  repeatedMistakes: string[];
  recommendedRevisionTopics: string[];
  suggestedNextActivities: string[];
  questionBreakdown: QuestionEvaluation[];
  summary: string;
  provenance: Provenance;
}

export interface PersonalAssessmentRecord {
  id: string;
  subject: string;
  topic: string;
  level: DifficultyLevel;
  goal: string;
  source: 'personal' | 'classroom';
  provenance: Provenance;
  questions: AssessmentQuestion[];
  answers: Record<string, string>;
  analysis?: UnderstandingAnalysis;
  createdAt: string;
}

export interface PersonalDoubtRecord {
  id: string;
  subject: string;
  topic: string;
  question: string;
  aiExplanation?: string;
  status: 'open' | 'clarified' | 'revisit';
  provenance: Provenance;
  createdAt: string;
}

export interface PersonalNoteRecord {
  id: string;
  subject: string;
  title: string;
  content: string;
  updatedAt: string;
}

export interface StudyTaskRecord {
  id: string;
  subject: string;
  title: string;
  dueDate: string;
  durationMinutes: number;
  completed: boolean;
  provenance?: Provenance;
}

export interface SavedQuestionRecord {
  id: string;
  subject: string;
  topic: string;
  prompt: string;
  note: string;
  createdAt: string;
}

export interface ClassroomAssessment {
  id: string;
  classroomId: string;
  title: string;
  topic: string;
  durationMinutes: number;
  kind: 'quiz' | 'final_10min' | 'concept_check';
  status: 'active' | 'closed';
  questions: AssessmentQuestion[];
  createdAt: string;
}

export interface ClassroomSubmission {
  id: string;
  classroomId: string;
  assessmentId?: string;
  studentLabel: string;
  isAnonymous: boolean;
  topic: string;
  kind: 'answer' | 'doubt';
  content: string;
  answerMap?: Record<string, string>;
  correctCount?: number;
  totalQuestions?: number;
  createdAt: string;
  provenance: Provenance;
}

export interface DoubtCluster {
  clusterTitle: string;
  studentCount: number;
  misconception: string;
  repeatedIncorrectReasoning: string;
  exampleStudentDoubt: string;
  urgency: 'high' | 'medium' | 'low';
}

export interface TopicUnderstandingRow {
  topic: string;
  understood: number;
  needsExplanation: number;
  misconception: number;
}

export interface QuestionResultRow {
  label: string;
  concept: string;
  accuracyPercent: number;
  mostCommonWrongAnswer: string;
}

export interface CommonDoubtReport {
  id: string;
  classroomId: string;
  classroomName: string;
  topicFocus: string;
  classroomSize: number;
  participatingStudents: number;
  teacherSummary: string;
  topicBreakdown: TopicUnderstandingRow[];
  doubtClusters: DoubtCluster[];
  questionResults: QuestionResultRow[];
  teachingImprovements: string[];
  suggestedRevisionQuestions: string[];
  provenance: Provenance;
  generatedAt: string;
}

export interface ClassroomRecord {
  id: string;
  teacherId: string;
  teacherName: string;
  name: string;
  subject: string;
  description: string;
  joinCode: string;
  studentCount: number;
  assessments: ClassroomAssessment[];
  submissions: ClassroomSubmission[];
  latestReport?: CommonDoubtReport;
  isSample?: boolean;
  createdAt: string;
}

export interface CommunityReply {
  id: string;
  postId: string;
  authorName: string;
  authorRole: UserRole;
  body: string;
  createdAt: string;
}

export interface CommunityPost {
  id: string;
  authorId: string;
  authorName: string;
  authorRole: UserRole;
  subject: string;
  kind: 'doubt' | 'discussion' | 'resource';
  title: string;
  body: string;
  resourceUrl?: string;
  replies: CommunityReply[];
  reportCount: number;
  status: 'active' | 'flagged';
  isSample?: boolean;
  createdAt: string;
}

export type AppView =
  | 'landing'
  | 'overview'
  | 'personal'
  | 'classrooms'
  | 'intelligence'
  | 'profile'
  | 'community'
  | 'assistant';
