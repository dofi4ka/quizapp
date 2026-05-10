import { defineDb, defineTable, column, NOW } from 'astro:db';

const UserSession = defineTable({
  columns: {
    id: column.text({ primaryKey: true }),
    createdAt: column.date({ default: NOW }),
  }
});

const UserQuestionStats = defineTable({
  columns: {
    sessionId: column.text({ references: () => UserSession.columns.id }),
    questionId: column.text(),
    correctAnswers: column.number({ default: 0 }),
    partialAnswers: column.number({ default: 0 }),
    incorrectAnswers: column.number({ default: 0 }),
    updatedAt: column.date({ default: NOW }),
  },
  indexes: [
    { on: ['sessionId', 'questionId'], unique: true }
  ]
});

const AnswerAttempt = defineTable({
  columns: {
    id: column.text({ primaryKey: true }),
    sessionId: column.text({ references: () => UserSession.columns.id }),
    questionId: column.text(),
    userAnswer: column.text(),
    verdict: column.text(), // 'correct' | 'partial' | 'incorrect'
    explanation: column.text(),
    createdAt: column.date({ default: NOW }),
  }
});

export default defineDb({
  tables: {
    UserSession,
    UserQuestionStats,
    AnswerAttempt
  }
});
