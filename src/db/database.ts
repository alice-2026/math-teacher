import Dexie, { type Table } from 'dexie';

export interface ProblemAttempt {
  id?: number;
  problemId: string;
  conceptId: string;
  correct: boolean;
  timeSpent: number;
  attempts: number;
  hintUsed: boolean;
  timestamp: Date;
}

export interface ConceptProgress {
  conceptId: string;
  status: 'not_started' | 'learning' | 'practicing' | 'mastered';
  problemsAttempted: number;
  problemsCorrect: number;
  accuracy: number;
  lastPracticed: Date;
  nextReview: Date;
  masteryScore: number;
}

export interface UserAchievement {
  achievementId: string;
  unlockedAt: Date;
  progress: number;
}

export interface StudySession {
  id?: number;
  startTime: Date;
  endTime: Date;
  duration: number;
  problemsSolved: number;
  conceptsExplored: string[];
}

export interface UserNote {
  id?: number;
  conceptId: string;
  content: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface UserSettings {
  key: string;
  theme: 'light' | 'dark';
  fontSize: 'small' | 'medium' | 'large';
  soundEnabled: boolean;
  streak: number;
  lastStudyDate: string;
  totalStudyTime: number;
}

export class MathExplorerDB extends Dexie {
  attempts!: Table<ProblemAttempt>;
  conceptProgress!: Table<ConceptProgress>;
  achievements!: Table<UserAchievement>;
  studySessions!: Table<StudySession>;
  notes!: Table<UserNote>;
  settings!: Table<UserSettings>;

  constructor() {
    super('MathExplorerDB');
    
    this.version(1).stores({
      attempts: '++id, problemId, conceptId, timestamp',
      conceptProgress: 'conceptId, status, lastPracticed, nextReview, accuracy',
      achievements: 'achievementId, unlockedAt',
      studySessions: '++id, startTime, endTime',
      notes: '++id, conceptId, updatedAt',
      settings: 'key'
    });
  }

  async recordAttempt(problemId: string, conceptId: string, correct: boolean, timeSpent: number, hintUsed: boolean) {
    return this.attempts.add({
      problemId,
      conceptId,
      correct,
      timeSpent,
      attempts: 1,
      hintUsed,
      timestamp: new Date()
    });
  }

  async updateConceptProgress(conceptId: string, correct: boolean) {
    const progress = await this.conceptProgress.get(conceptId);
    
    if (!progress) {
      return this.conceptProgress.add({
        conceptId,
        status: 'learning',
        problemsAttempted: 1,
        problemsCorrect: correct ? 1 : 0,
        accuracy: correct ? 100 : 0,
        lastPracticed: new Date(),
        nextReview: this.calculateNextReview(0),
        masteryScore: 0
      });
    }

    const newAttempted = progress.problemsAttempted + 1;
    const newCorrect = progress.problemsCorrect + (correct ? 1 : 0);
    const newAccuracy = (newCorrect / newAttempted) * 100;

    let newStatus = progress.status;
    if (newAccuracy >= 90 && newAttempted >= 10) {
      newStatus = 'mastered';
    } else if (newAccuracy >= 70) {
      newStatus = 'practicing';
    }

    return this.conceptProgress.update(conceptId, {
      problemsAttempted: newAttempted,
      problemsCorrect: newCorrect,
      accuracy: newAccuracy,
      status: newStatus,
      lastPracticed: new Date(),
      nextReview: this.calculateNextReview(newAccuracy),
      masteryScore: newAccuracy
    });
  }

  private calculateNextReview(accuracy: number): Date {
    const now = new Date();
    let daysUntilReview: number;

    if (accuracy >= 90) {
      daysUntilReview = 7;
    } else if (accuracy >= 70) {
      daysUntilReview = 3;
    } else {
      daysUntilReview = 1;
    }

    return new Date(now.getTime() + daysUntilReview * 24 * 60 * 60 * 1000);
  }

  async exportAllData(): Promise<string> {
    const data = {
      version: '1.0',
      exportDate: new Date().toISOString(),
      attempts: await this.attempts.toArray(),
      conceptProgress: await this.conceptProgress.toArray(),
      achievements: await this.achievements.toArray(),
      studySessions: await this.studySessions.toArray(),
      notes: await this.notes.toArray(),
      settings: await this.settings.toArray()
    };

    return JSON.stringify(data, null, 2);
  }

  async importAllData(jsonData: string): Promise<void> {
    const data = JSON.parse(jsonData);

    await this.transaction('rw',
      this.attempts,
      this.conceptProgress,
      this.achievements,
      this.studySessions,
      this.notes,
      this.settings,
      async () => {
        await this.attempts.clear();
        await this.attempts.bulkAdd(data.attempts);

        await this.conceptProgress.clear();
        await this.conceptProgress.bulkAdd(data.conceptProgress);

        await this.achievements.clear();
        await this.achievements.bulkAdd(data.achievements);

        await this.studySessions.clear();
        await this.studySessions.bulkAdd(data.studySessions);

        await this.notes.clear();
        await this.notes.bulkAdd(data.notes);

        await this.settings.clear();
        await this.settings.bulkAdd(data.settings);
      }
    );
  }
}

export const db = new MathExplorerDB();
