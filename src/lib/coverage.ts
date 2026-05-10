import type { Question, Topic } from "../data/topics";

export type QuestionStats = {
  questionId: string;
  correctAnswers: number;
  partialAnswers: number;
  incorrectAnswers: number;
};

export function isQuestionCovered(stats: QuestionStats | undefined): boolean {
  if (!stats) return false;
  return stats.correctAnswers >= stats.incorrectAnswers + 3;
}

export function getTopicCoverage(topic: Topic, stats: QuestionStats[]): {
  coveredQuestions: number;
  totalQuestions: number;
  coveragePercentage: number;
} {
  const totalQuestions = topic.questions.length;
  if (totalQuestions === 0) {
    return { coveredQuestions: 0, totalQuestions: 0, coveragePercentage: 0 };
  }

  let coveredQuestions = 0;
  for (const question of topic.questions) {
    const qStats = stats.find(s => s.questionId === question.id);
    if (isQuestionCovered(qStats)) {
      coveredQuestions++;
    }
  }

  const coveragePercentage = Math.round((coveredQuestions / totalQuestions) * 100);

  return {
    coveredQuestions,
    totalQuestions,
    coveragePercentage,
  };
}

export function getUncoveredQuestions(topic: Topic, stats: QuestionStats[]): Question[] {
  return topic.questions.filter(q => {
    const qStats = stats.find(s => s.questionId === q.id);
    return !isQuestionCovered(qStats);
  });
}

export function shuffleQuestions(questions: Question[]): Question[] {
  const shuffled = [...questions];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}
