import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut as firebaseSignOut,
} from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  deleteDoc,
  increment,
} from 'firebase/firestore';
import {
  auth,
  db,
  googleProvider,
  handleFirestoreError,
  OperationType,
  testConnection,
} from '../lib/firebase';
import {
  DEMO_USERS,
  INITIAL_CLASSROOMS,
  INITIAL_COMMUNITY_POSTS,
  INITIAL_NOTES,
  INITIAL_PERSONAL_ASSESSMENTS,
  INITIAL_PERSONAL_DOUBTS,
  INITIAL_SAVED_QUESTIONS,
  INITIAL_STUDY_TASKS,
} from '../lib/demoData';
import type {
  AppView,
  ClassroomAssessment,
  ClassroomRecord,
  ClassroomSubmission,
  CommonDoubtReport,
  CommunityPost,
  CommunityReply,
  PersonalAssessmentRecord,
  PersonalDoubtRecord,
  PersonalNoteRecord,
  SavedQuestionRecord,
  StudyTaskRecord,
  UserProfile,
  UserRole,
} from '../types';

const DEMO_STORAGE_KEY = 'classconnect_demo_state_v1';

interface AppContextValue {
  user: UserProfile | null;
  authReady: boolean;
  isDemoMode: boolean;
  activeView: AppView;
  setActiveView: (view: AppView) => void;
  authModalOpen: boolean;
  authModalTab: 'login' | 'register';
  openAuthModal: (tab?: 'login' | 'register', preselectedRole?: UserRole) => void;
  closeAuthModal: () => void;
  pendingRole: UserRole;
  setPendingRole: (role: UserRole) => void;
  loginWithGoogle: (role: UserRole) => Promise<void>;
  enterDemoMode: (role: UserRole) => void;
  logout: () => Promise<void>;
  updateUserProfile: (updates: Partial<Pick<UserProfile, 'displayName' | 'role' | 'subjects' | 'learningGoals'>>) => Promise<void>;
  assessments: PersonalAssessmentRecord[];
  addAssessment: (record: PersonalAssessmentRecord) => Promise<void>;
  doubts: PersonalDoubtRecord[];
  addDoubt: (record: PersonalDoubtRecord) => Promise<void>;
  updateDoubt: (id: string, updates: Partial<PersonalDoubtRecord>) => Promise<void>;
  deleteDoubt: (id: string) => Promise<void>;
  notes: PersonalNoteRecord[];
  addNote: (record: PersonalNoteRecord) => Promise<void>;
  updateNote: (id: string, updates: Partial<PersonalNoteRecord>) => Promise<void>;
  deleteNote: (id: string) => Promise<void>;
  studyTasks: StudyTaskRecord[];
  addStudyTask: (record: StudyTaskRecord) => Promise<void>;
  toggleStudyTask: (id: string) => Promise<void>;
  deleteStudyTask: (id: string) => Promise<void>;
  savedQuestions: SavedQuestionRecord[];
  addSavedQuestion: (record: SavedQuestionRecord) => Promise<void>;
  deleteSavedQuestion: (id: string) => Promise<void>;
  classrooms: ClassroomRecord[];
  createClassroom: (input: { name: string; subject: string; description: string }) => Promise<ClassroomRecord>;
  joinClassroomByCode: (code: string) => Promise<{ ok: boolean; message: string; classroom?: ClassroomRecord }>;
  addClassroomAssessment: (classroomId: string, assessment: ClassroomAssessment) => void;
  submitToClassroom: (classroomId: string, submission: ClassroomSubmission) => Promise<void>;
  saveClassroomReport: (classroomId: string, report: CommonDoubtReport) => void;
  communityPosts: CommunityPost[];
  createCommunityPost: (input: { subject: string; kind: CommunityPost['kind']; title: string; body: string; resourceUrl?: string }) => Promise<void>;
  addCommunityReply: (postId: string, body: string) => Promise<void>;
  reportCommunityPost: (postId: string, reason: string) => Promise<void>;
  selectedClassroomId: string | null;
  setSelectedClassroomId: (id: string | null) => void;
}

const AppContext = createContext<AppContextValue | undefined>(undefined);

function safeId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

function makeJoinCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < 6; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<UserProfile | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [activeView, setActiveView] = useState<AppView>('landing');
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authModalTab, setAuthModalTab] = useState<'login' | 'register'>('login');
  const [pendingRole, setPendingRole] = useState<UserRole>('student');

  const [assessments, setAssessments] = useState<PersonalAssessmentRecord[]>(INITIAL_PERSONAL_ASSESSMENTS);
  const [doubts, setDoubts] = useState<PersonalDoubtRecord[]>(INITIAL_PERSONAL_DOUBTS);
  const [notes, setNotes] = useState<PersonalNoteRecord[]>(INITIAL_NOTES);
  const [studyTasks, setStudyTasks] = useState<StudyTaskRecord[]>(INITIAL_STUDY_TASKS);
  const [savedQuestions, setSavedQuestions] = useState<SavedQuestionRecord[]>(INITIAL_SAVED_QUESTIONS);
  const [classrooms, setClassrooms] = useState<ClassroomRecord[]>(INITIAL_CLASSROOMS);
  const [communityPosts, setCommunityPosts] = useState<CommunityPost[]>(INITIAL_COMMUNITY_POSTS);
  const [selectedClassroomId, setSelectedClassroomId] = useState<string | null>(INITIAL_CLASSROOMS[0].id);

  const isDemoMode = Boolean(user?.isDemo);

  // Persist demo workspace state so judges keep their changes across refreshes
  useEffect(() => {
    if (!isDemoMode) return;
    try {
      const payload = {
        assessments,
        doubts,
        notes,
        studyTasks,
        savedQuestions,
        classrooms,
        communityPosts,
      };
      localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota errors
    }
  }, [isDemoMode, assessments, doubts, notes, studyTasks, savedQuestions, classrooms, communityPosts]);

  const loadDemoData = useCallback(() => {
    try {
      const raw = localStorage.getItem(DEMO_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed.assessments)) setAssessments(parsed.assessments);
        if (Array.isArray(parsed.doubts)) setDoubts(parsed.doubts);
        if (Array.isArray(parsed.notes)) setNotes(parsed.notes);
        if (Array.isArray(parsed.studyTasks)) setStudyTasks(parsed.studyTasks);
        if (Array.isArray(parsed.savedQuestions)) setSavedQuestions(parsed.savedQuestions);
        if (Array.isArray(parsed.classrooms) && parsed.classrooms.length > 0) {
          setClassrooms(parsed.classrooms);
          setSelectedClassroomId(parsed.classrooms[0].id);
        }
        if (Array.isArray(parsed.communityPosts)) setCommunityPosts(parsed.communityPosts);
        return;
      }
    } catch {
      // Fall through to clean defaults
    }
    setAssessments(INITIAL_PERSONAL_ASSESSMENTS);
    setDoubts(INITIAL_PERSONAL_DOUBTS);
    setNotes(INITIAL_NOTES);
    setStudyTasks(INITIAL_STUDY_TASKS);
    setSavedQuestions(INITIAL_SAVED_QUESTIONS);
    setClassrooms(INITIAL_CLASSROOMS);
    setSelectedClassroomId(INITIAL_CLASSROOMS[0].id);
    setCommunityPosts(INITIAL_COMMUNITY_POSTS);
  }, []);

  const loadUserFirestoreData = useCallback(async (uid: string) => {
    try {
      const [assessSnap, doubtSnap, noteSnap, taskSnap, savedSnap, classSnap, postSnap] = await Promise.all([
        getDocs(query(collection(db, 'personalAssessments'), where('ownerId', '==', uid), limit(30))),
        getDocs(query(collection(db, 'personalDoubts'), where('ownerId', '==', uid), limit(30))),
        getDocs(query(collection(db, 'personalNotes'), where('ownerId', '==', uid), limit(30))),
        getDocs(query(collection(db, 'studyTasks'), where('ownerId', '==', uid), limit(40))),
        getDocs(query(collection(db, 'savedQuestions'), where('ownerId', '==', uid), limit(40))),
        getDocs(query(collection(db, 'classrooms'), where('teacherId', '==', uid), limit(20))),
        getDocs(query(collection(db, 'communityPosts'), where('status', '==', 'active'), limit(30))),
      ]);

      if (!assessSnap.empty) {
        setAssessments(
          assessSnap.docs.map((d) => {
            const data = d.data();
            return {
              id: data.id,
              subject: data.subject,
              topic: data.topic,
              level: data.level,
              goal: data.goal || '',
              source: data.source,
              provenance: data.provenance,
              questions: [],
              answers: {},
              analysis: {
                estimatedLevel: data.estimatedLevel || 'Snapshot Recorded',
                levelCaveat: 'Synced from your private Firestore history.',
                understandingScore: data.understandingScore,
                strengths: [],
                misunderstandings: [],
                repeatedMistakes: [],
                recommendedRevisionTopics: [],
                suggestedNextActivities: [],
                questionBreakdown: [],
                summary: '',
                provenance: data.provenance,
              },
              createdAt: data.createdAt?.toDate?.().toISOString() || new Date().toISOString(),
            };
          })
        );
      } else {
        setAssessments([]);
      }

      setDoubts(
        doubtSnap.docs.map((d) => {
          const data = d.data();
          return {
            id: data.id,
            subject: data.subject,
            topic: data.topic || '',
            question: data.question,
            aiExplanation: data.aiExplanation,
            status: data.status,
            provenance: data.provenance,
            createdAt: data.createdAt?.toDate?.().toISOString() || new Date().toISOString(),
          };
        })
      );

      setNotes(
        noteSnap.docs.map((d) => {
          const data = d.data();
          return {
            id: data.id,
            subject: data.subject,
            title: data.title,
            content: data.content,
            updatedAt: data.updatedAt?.toDate?.().toISOString() || new Date().toISOString(),
          };
        })
      );

      setStudyTasks(
        taskSnap.docs.map((d) => {
          const data = d.data();
          return {
            id: data.id,
            subject: data.subject,
            title: data.title,
            dueDate: data.dueDate || 'This week',
            durationMinutes: data.durationMinutes || 20,
            completed: Boolean(data.completed),
            provenance: 'user',
          };
        })
      );

      setSavedQuestions(
        savedSnap.docs.map((d) => {
          const data = d.data();
          return {
            id: data.id,
            subject: data.subject,
            topic: data.topic || '',
            prompt: data.prompt,
            note: data.note || '',
            createdAt: data.createdAt?.toDate?.().toISOString() || new Date().toISOString(),
          };
        })
      );

      if (!classSnap.empty) {
        const fetchedRooms: ClassroomRecord[] = classSnap.docs.map((d) => {
          const data = d.data();
          return {
            id: data.id,
            teacherId: data.teacherId,
            teacherName: data.teacherName,
            name: data.name,
            subject: data.subject,
            description: data.description || '',
            joinCode: data.joinCode,
            studentCount: data.studentCount || 0,
            assessments: [],
            submissions: [],
            createdAt: data.createdAt?.toDate?.().toISOString() || new Date().toISOString(),
          };
        });
        setClassrooms([...fetchedRooms, ...INITIAL_CLASSROOMS]);
        setSelectedClassroomId(fetchedRooms[0].id);
      } else {
        setClassrooms(INITIAL_CLASSROOMS);
      }

      if (!postSnap.empty) {
        const posts: CommunityPost[] = postSnap.docs.map((d) => {
          const data = d.data();
          return {
            id: data.id,
            authorId: data.authorId,
            authorName: data.authorName,
            authorRole: data.authorRole,
            subject: data.subject,
            kind: data.kind,
            title: data.title,
            body: data.body,
            resourceUrl: data.resourceUrl,
            replies: [],
            reportCount: data.reportCount || 0,
            status: data.status,
            createdAt: data.createdAt?.toDate?.().toISOString() || new Date().toISOString(),
          };
        });
        setCommunityPosts([...posts, ...INITIAL_COMMUNITY_POSTS]);
      } else {
        setCommunityPosts(INITIAL_COMMUNITY_POSTS);
      }
    } catch (error) {
      // Non-fatal fallback on initial empty load, surface via structured logger
      console.warn('Firestore initial data fetch warning:', error);
    }
  }, []);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      if (fbUser) {
        void testConnection();
        try {
          const profileRef = doc(db, 'users', fbUser.uid);
          const snap = await getDoc(profileRef);
          if (snap.exists()) {
            const data = snap.data();
            const profile: UserProfile = {
              uid: data.uid,
              email: data.email,
              displayName: data.displayName,
              role: data.role,
              subjects: Array.isArray(data.subjects) ? data.subjects : ['Physics', 'Mathematics'],
              learningGoals: data.learningGoals || '',
              isDemo: false,
              createdAt: data.createdAt?.toDate?.().toISOString() || new Date().toISOString(),
            };
            setUser(profile);
            setActiveView((prev) => (prev === 'landing' ? 'overview' : prev));
            await loadUserFirestoreData(fbUser.uid);
          } else {
            const roleToUse = pendingRole;
            const displayName = (fbUser.displayName || fbUser.email?.split('@')[0] || 'Learner').slice(0, 100);
            const email = (fbUser.email || 'user@classconnect.edu').slice(0, 200);
            await setDoc(profileRef, {
              uid: fbUser.uid,
              email,
              displayName,
              role: roleToUse,
              subjects: ['Physics', 'Mathematics'],
              learningGoals: 'Build deeper conceptual clarity across core topics.',
              createdAt: serverTimestamp(),
              updatedAt: serverTimestamp(),
            });
            await setDoc(doc(db, 'publicProfiles', fbUser.uid), {
              uid: fbUser.uid,
              displayName,
              role: roleToUse,
              updatedAt: serverTimestamp(),
            });
            setUser({
              uid: fbUser.uid,
              email,
              displayName,
              role: roleToUse,
              subjects: ['Physics', 'Mathematics'],
              learningGoals: 'Build deeper conceptual clarity across core topics.',
              isDemo: false,
              createdAt: new Date().toISOString(),
            });
            setActiveView('overview');
            await loadUserFirestoreData(fbUser.uid);
          }
        } catch (error) {
          handleFirestoreError(error, OperationType.GET, `users/${fbUser.uid}`);
        }
      }
      setAuthReady(true);
    });
    return unsub;
  }, [loadUserFirestoreData, pendingRole]);

  const openAuthModal = useCallback((tab: 'login' | 'register' = 'login', role?: UserRole) => {
    setAuthModalTab(tab);
    if (role) setPendingRole(role);
    setAuthModalOpen(true);
  }, []);

  const closeAuthModal = useCallback(() => setAuthModalOpen(false), []);

  const loginWithGoogle = useCallback(async (role: UserRole) => {
    setPendingRole(role);
    const cred = await signInWithPopup(auth, googleProvider);
    if (cred.user) {
      const profileRef = doc(db, 'users', cred.user.uid);
      const snap = await getDoc(profileRef);
      if (snap.exists()) {
        const data = snap.data();
        setUser({
          uid: data.uid,
          email: data.email,
          displayName: data.displayName,
          role: data.role,
          subjects: Array.isArray(data.subjects) ? data.subjects : [],
          learningGoals: data.learningGoals || '',
          isDemo: false,
          createdAt: data.createdAt?.toDate?.().toISOString() || new Date().toISOString(),
        });
      } else {
        const displayName = (cred.user.displayName || cred.user.email?.split('@')[0] || 'Learner').slice(0, 100);
        const email = (cred.user.email || 'user@classconnect.edu').slice(0, 200);
        await setDoc(profileRef, {
          uid: cred.user.uid,
          email,
          displayName,
          role,
          subjects: ['Physics', 'Mathematics'],
          learningGoals: 'Build deeper conceptual clarity across core topics.',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        await setDoc(doc(db, 'publicProfiles', cred.user.uid), {
          uid: cred.user.uid,
          displayName,
          role,
          updatedAt: serverTimestamp(),
        });
        setUser({
          uid: cred.user.uid,
          email,
          displayName,
          role,
          subjects: ['Physics', 'Mathematics'],
          learningGoals: 'Build deeper conceptual clarity across core topics.',
          isDemo: false,
          createdAt: new Date().toISOString(),
        });
      }
      setAuthModalOpen(false);
      setActiveView('overview');
      await loadUserFirestoreData(cred.user.uid);
    }
  }, [loadUserFirestoreData]);

  const enterDemoMode = useCallback((role: UserRole) => {
    loadDemoData();
    setUser(DEMO_USERS[role]);
    setAuthModalOpen(false);
    setActiveView('overview');
  }, [loadDemoData]);

  const logout = useCallback(async () => {
    if (user && !user.isDemo) {
      await firebaseSignOut(auth);
    }
    setUser(null);
    setActiveView('landing');
  }, [user]);

  const updateUserProfile = useCallback(async (updates: Partial<Pick<UserProfile, 'displayName' | 'role' | 'subjects' | 'learningGoals'>>) => {
    if (!user) return;
    const next = { ...user, ...updates };
    setUser(next);
    if (!user.isDemo) {
      const path = `users/${user.uid}`;
      try {
        await updateDoc(doc(db, 'users', user.uid), {
          displayName: next.displayName.slice(0, 100),
          role: next.role,
          subjects: next.subjects.slice(0, 10),
          learningGoals: next.learningGoals.slice(0, 600),
          updatedAt: serverTimestamp(),
        });
        await updateDoc(doc(db, 'publicProfiles', user.uid), {
          displayName: next.displayName.slice(0, 100),
          role: next.role,
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, path);
      }
    }
  }, [user]);

  const addAssessment = useCallback(async (record: PersonalAssessmentRecord) => {
    setAssessments((prev) => [record, ...prev]);
    if (user && !user.isDemo) {
      const path = `personalAssessments/${record.id}`;
      try {
        await setDoc(doc(db, 'personalAssessments', record.id), {
          id: record.id,
          ownerId: user.uid,
          subject: record.subject.slice(0, 100),
          topic: record.topic.slice(0, 160),
          level: record.level,
          goal: record.goal.slice(0, 400),
          source: record.source,
          provenance: record.provenance,
          estimatedLevel: (record.analysis?.estimatedLevel || 'Recorded').slice(0, 120),
          understandingScore: record.analysis?.understandingScore ?? 0,
          createdAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, path);
      }
    }
  }, [user]);

  const addDoubt = useCallback(async (record: PersonalDoubtRecord) => {
    setDoubts((prev) => [record, ...prev]);
    if (user && !user.isDemo) {
      const path = `personalDoubts/${record.id}`;
      try {
        await setDoc(doc(db, 'personalDoubts', record.id), {
          id: record.id,
          ownerId: user.uid,
          subject: record.subject.slice(0, 100),
          topic: record.topic.slice(0, 160),
          question: record.question.slice(0, 1500),
          ...(record.aiExplanation ? { aiExplanation: record.aiExplanation.slice(0, 4000) } : {}),
          status: record.status,
          provenance: record.provenance,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, path);
      }
    }
  }, [user]);

  const updateDoubt = useCallback(async (id: string, updates: Partial<PersonalDoubtRecord>) => {
    setDoubts((prev) => prev.map((d) => (d.id === id ? { ...d, ...updates } : d)));
    if (user && !user.isDemo) {
      const path = `personalDoubts/${id}`;
      try {
        await updateDoc(doc(db, 'personalDoubts', id), {
          ...(updates.aiExplanation !== undefined ? { aiExplanation: updates.aiExplanation.slice(0, 4000) } : {}),
          ...(updates.status ? { status: updates.status } : {}),
          ...(updates.provenance ? { provenance: updates.provenance } : {}),
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, path);
      }
    }
  }, [user]);

  const deleteDoubt = useCallback(async (id: string) => {
    setDoubts((prev) => prev.filter((d) => d.id !== id));
    if (user && !user.isDemo) {
      try {
        await deleteDoc(doc(db, 'personalDoubts', id));
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, `personalDoubts/${id}`);
      }
    }
  }, [user]);

  const addNote = useCallback(async (record: PersonalNoteRecord) => {
    setNotes((prev) => [record, ...prev]);
    if (user && !user.isDemo) {
      try {
        await setDoc(doc(db, 'personalNotes', record.id), {
          id: record.id,
          ownerId: user.uid,
          subject: record.subject.slice(0, 100),
          title: record.title.slice(0, 160),
          content: record.content.slice(0, 5000),
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, `personalNotes/${record.id}`);
      }
    }
  }, [user]);

  const updateNote = useCallback(async (id: string, updates: Partial<PersonalNoteRecord>) => {
    setNotes((prev) => prev.map((n) => (n.id === id ? { ...n, ...updates, updatedAt: new Date().toISOString() } : n)));
    if (user && !user.isDemo) {
      try {
        await updateDoc(doc(db, 'personalNotes', id), {
          ...(updates.subject ? { subject: updates.subject.slice(0, 100) } : {}),
          ...(updates.title ? { title: updates.title.slice(0, 160) } : {}),
          ...(updates.content !== undefined ? { content: updates.content.slice(0, 5000) } : {}),
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `personalNotes/${id}`);
      }
    }
  }, [user]);

  const deleteNote = useCallback(async (id: string) => {
    setNotes((prev) => prev.filter((n) => n.id !== id));
    if (user && !user.isDemo) {
      try {
        await deleteDoc(doc(db, 'personalNotes', id));
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, `personalNotes/${id}`);
      }
    }
  }, [user]);

  const addStudyTask = useCallback(async (record: StudyTaskRecord) => {
    setStudyTasks((prev) => [record, ...prev]);
    if (user && !user.isDemo) {
      try {
        await setDoc(doc(db, 'studyTasks', record.id), {
          id: record.id,
          ownerId: user.uid,
          subject: record.subject.slice(0, 100),
          title: record.title.slice(0, 200),
          dueDate: record.dueDate.slice(0, 40),
          durationMinutes: Math.max(5, Math.min(600, record.durationMinutes || 20)),
          completed: record.completed,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, `studyTasks/${record.id}`);
      }
    }
  }, [user]);

  const toggleStudyTask = useCallback(async (id: string) => {
    let nextCompleted = false;
    setStudyTasks((prev) =>
      prev.map((t) => {
        if (t.id === id) {
          nextCompleted = !t.completed;
          return { ...t, completed: nextCompleted };
        }
        return t;
      })
    );
    if (user && !user.isDemo) {
      try {
        await updateDoc(doc(db, 'studyTasks', id), {
          completed: nextCompleted,
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.UPDATE, `studyTasks/${id}`);
      }
    }
  }, [user]);

  const deleteStudyTask = useCallback(async (id: string) => {
    setStudyTasks((prev) => prev.filter((t) => t.id !== id));
    if (user && !user.isDemo) {
      try {
        await deleteDoc(doc(db, 'studyTasks', id));
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, `studyTasks/${id}`);
      }
    }
  }, [user]);

  const addSavedQuestion = useCallback(async (record: SavedQuestionRecord) => {
    setSavedQuestions((prev) => [record, ...prev]);
    if (user && !user.isDemo) {
      try {
        await setDoc(doc(db, 'savedQuestions', record.id), {
          id: record.id,
          ownerId: user.uid,
          subject: record.subject.slice(0, 100),
          topic: record.topic.slice(0, 160),
          prompt: record.prompt.slice(0, 1200),
          note: record.note.slice(0, 1500),
          createdAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, `savedQuestions/${record.id}`);
      }
    }
  }, [user]);

  const deleteSavedQuestion = useCallback(async (id: string) => {
    setSavedQuestions((prev) => prev.filter((q) => q.id !== id));
    if (user && !user.isDemo) {
      try {
        await deleteDoc(doc(db, 'savedQuestions', id));
      } catch (error) {
        handleFirestoreError(error, OperationType.DELETE, `savedQuestions/${id}`);
      }
    }
  }, [user]);

  const createClassroom = useCallback(async (input: { name: string; subject: string; description: string }) => {
    const id = safeId('cls');
    const joinCode = makeJoinCode();
    const record: ClassroomRecord = {
      id,
      teacherId: user?.uid || 'local-teacher',
      teacherName: user?.displayName || 'Educator',
      name: input.name.trim(),
      subject: input.subject.trim(),
      description: input.description.trim(),
      joinCode,
      studentCount: 0,
      assessments: [],
      submissions: [],
      isSample: Boolean(user?.isDemo),
      createdAt: new Date().toISOString(),
    };
    setClassrooms((prev) => [record, ...prev]);
    setSelectedClassroomId(id);

    if (user && !user.isDemo) {
      try {
        await setDoc(doc(db, 'classrooms', id), {
          id,
          teacherId: user.uid,
          teacherName: user.displayName.slice(0, 100),
          name: record.name.slice(0, 140),
          subject: record.subject.slice(0, 100),
          description: record.description.slice(0, 600),
          joinCode,
          studentCount: 0,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
        await setDoc(doc(db, 'classroomCodes', joinCode), {
          joinCode,
          classroomId: id,
          teacherId: user.uid,
          name: record.name.slice(0, 140),
          subject: record.subject.slice(0, 100),
          createdAt: serverTimestamp(),
        });
        await setDoc(doc(db, 'classrooms', id, 'members', user.uid), {
          userId: user.uid,
          classroomId: id,
          displayName: user.displayName.slice(0, 100),
          role: 'teacher',
          joinedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, `classrooms/${id}`);
      }
    }
    return record;
  }, [user]);

  const joinClassroomByCode = useCallback(async (rawCode: string): Promise<{ ok: boolean; message: string; classroom?: ClassroomRecord }> => {
    const code = rawCode.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (code.length < 4) {
      return { ok: false, message: 'Enter a valid classroom invite code (e.g., PHY201).' };
    }
    const existingLocal = classrooms.find((c) => c.joinCode === code);
    if (existingLocal) {
      setSelectedClassroomId(existingLocal.id);
      return { ok: true, message: `Joined ${existingLocal.name}.`, classroom: existingLocal };
    }
    if (user && !user.isDemo) {
      try {
        const codeSnap = await getDoc(doc(db, 'classroomCodes', code));
        if (!codeSnap.exists()) {
          return { ok: false, message: `No classroom found with code "${code}". Try PHY201 or DSA204.` };
        }
        const info = codeSnap.data();
        const classroomId = info.classroomId;
        await setDoc(doc(db, 'classrooms', classroomId, 'members', user.uid), {
          userId: user.uid,
          classroomId,
          displayName: user.displayName.slice(0, 100),
          role: 'student',
          joinedAt: serverTimestamp(),
        });
        await updateDoc(doc(db, 'classrooms', classroomId), {
          studentCount: increment(1),
          updatedAt: serverTimestamp(),
        });
        const newRoom: ClassroomRecord = {
          id: classroomId,
          teacherId: info.teacherId,
          teacherName: 'Classroom Instructor',
          name: info.name,
          subject: info.subject,
          description: 'Joined via invite code.',
          joinCode: code,
          studentCount: 1,
          assessments: [],
          submissions: [],
          createdAt: new Date().toISOString(),
        };
        setClassrooms((prev) => [newRoom, ...prev]);
        setSelectedClassroomId(classroomId);
        return { ok: true, message: `Joined ${newRoom.name}.`, classroom: newRoom };
      } catch (error) {
        console.error(error);
        return { ok: false, message: 'Unable to join classroom right now. Check the code and try again.' };
      }
    }
    return { ok: false, message: `No classroom matched code "${code}". Try PHY201 or DSA204.` };
  }, [classrooms, user]);

  const addClassroomAssessment = useCallback((classroomId: string, assessment: ClassroomAssessment) => {
    setClassrooms((prev) =>
      prev.map((c) => (c.id === classroomId ? { ...c, assessments: [assessment, ...c.assessments] } : c))
    );
  }, []);

  const submitToClassroom = useCallback(async (classroomId: string, submission: ClassroomSubmission) => {
    setClassrooms((prev) =>
      prev.map((c) => (c.id === classroomId ? { ...c, submissions: [submission, ...c.submissions] } : c))
    );
    const room = classrooms.find((c) => c.id === classroomId);
    if (user && !user.isDemo && room && !room.isSample) {
      try {
        await setDoc(doc(db, 'classrooms', classroomId, 'submissions', submission.id), {
          id: submission.id,
          classroomId,
          ...(submission.assessmentId ? { assessmentId: submission.assessmentId } : {}),
          studentId: user.uid,
          studentLabel: submission.isAnonymous ? 'Anonymous' : user.displayName.slice(0, 100),
          isAnonymous: submission.isAnonymous,
          topic: submission.topic.slice(0, 160),
          content: submission.content.slice(0, 3000),
          kind: submission.kind,
          createdAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, `classrooms/${classroomId}/submissions/${submission.id}`);
      }
    }
  }, [classrooms, user]);

  const saveClassroomReport = useCallback((classroomId: string, report: CommonDoubtReport) => {
    setClassrooms((prev) =>
      prev.map((c) => (c.id === classroomId ? { ...c, latestReport: report } : c))
    );
  }, []);

  const createCommunityPost = useCallback(async (input: { subject: string; kind: CommunityPost['kind']; title: string; body: string; resourceUrl?: string }) => {
    if (!user) return;
    const id = safeId('post');
    const post: CommunityPost = {
      id,
      authorId: user.uid,
      authorName: user.displayName,
      authorRole: user.role,
      subject: input.subject,
      kind: input.kind,
      title: input.title.trim(),
      body: input.body.trim(),
      resourceUrl: input.resourceUrl?.trim() || undefined,
      replies: [],
      reportCount: 0,
      status: 'active',
      isSample: Boolean(user.isDemo),
      createdAt: new Date().toISOString(),
    };
    setCommunityPosts((prev) => [post, ...prev]);

    if (!user.isDemo) {
      try {
        await setDoc(doc(db, 'communityPosts', id), {
          id,
          authorId: user.uid,
          authorName: user.displayName.slice(0, 100),
          authorRole: user.role,
          subject: input.subject.slice(0, 100),
          kind: input.kind,
          title: post.title.slice(0, 180),
          body: post.body.slice(0, 3000),
          ...(post.resourceUrl ? { resourceUrl: post.resourceUrl.slice(0, 400) } : {}),
          replyCount: 0,
          reportCount: 0,
          status: 'active',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, `communityPosts/${id}`);
      }
    }
  }, [user]);

  const addCommunityReply = useCallback(async (postId: string, body: string) => {
    if (!user || !body.trim()) return;
    const reply: CommunityReply = {
      id: safeId('rep'),
      postId,
      authorName: user.displayName,
      authorRole: user.role,
      body: body.trim(),
      createdAt: new Date().toISOString(),
    };
    setCommunityPosts((prev) =>
      prev.map((p) => (p.id === postId ? { ...p, replies: [...p.replies, reply] } : p))
    );
    const target = communityPosts.find((p) => p.id === postId);
    if (!user.isDemo && target && !target.isSample) {
      try {
        await setDoc(doc(db, 'communityPosts', postId, 'replies', reply.id), {
          id: reply.id,
          postId,
          authorId: user.uid,
          authorName: user.displayName.slice(0, 100),
          authorRole: user.role,
          body: reply.body.slice(0, 2000),
          createdAt: serverTimestamp(),
        });
        await updateDoc(doc(db, 'communityPosts', postId), {
          replyCount: increment(1),
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, `communityPosts/${postId}/replies/${reply.id}`);
      }
    }
  }, [communityPosts, user]);

  const reportCommunityPost = useCallback(async (postId: string, reason: string) => {
    if (!user || !reason.trim()) return;
    setCommunityPosts((prev) =>
      prev.map((p) =>
        p.id === postId
          ? {
              ...p,
              reportCount: p.reportCount + 1,
              status: p.reportCount + 1 >= 3 ? 'flagged' : p.status,
            }
          : p
      )
    );
    const target = communityPosts.find((p) => p.id === postId);
    if (!user.isDemo && target && !target.isSample) {
      const reportId = safeId('rpt');
      try {
        await setDoc(doc(db, 'communityReports', reportId), {
          id: reportId,
          postId,
          reporterId: user.uid,
          reason: reason.trim().slice(0, 500),
          createdAt: serverTimestamp(),
        });
        const nextCount = target.reportCount + 1;
        await updateDoc(doc(db, 'communityPosts', postId), {
          reportCount: nextCount,
          status: nextCount >= 3 ? 'flagged' : target.status,
          updatedAt: serverTimestamp(),
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.CREATE, `communityReports/${reportId}`);
      }
    }
  }, [communityPosts, user]);

  return (
    <AppContext.Provider
      value={{
        user,
        authReady,
        isDemoMode,
        activeView,
        setActiveView,
        authModalOpen,
        authModalTab,
        openAuthModal,
        closeAuthModal,
        pendingRole,
        setPendingRole,
        loginWithGoogle,
        enterDemoMode,
        logout,
        updateUserProfile,
        assessments,
        addAssessment,
        doubts,
        addDoubt,
        updateDoubt,
        deleteDoubt,
        notes,
        addNote,
        updateNote,
        deleteNote,
        studyTasks,
        addStudyTask,
        toggleStudyTask,
        deleteStudyTask,
        savedQuestions,
        addSavedQuestion,
        deleteSavedQuestion,
        classrooms,
        createClassroom,
        joinClassroomByCode,
        addClassroomAssessment,
        submitToClassroom,
        saveClassroomReport,
        communityPosts,
        createCommunityPost,
        addCommunityReply,
        reportCommunityPost,
        selectedClassroomId,
        setSelectedClassroomId,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
