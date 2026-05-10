import type { APIRoute } from "astro";
import { getTopicById } from "../../../data/topics";
import { db, UserQuestionStats, eq } from "astro:db";
import { getTopicCoverage, getUncoveredQuestions, shuffleQuestions } from "../../../lib/coverage";

export const GET: APIRoute = async ({ params, locals }) => {
  const topicId = params.topicId;
  const sessionId = locals.sessionId;

  if (!topicId) {
    return new Response(JSON.stringify({ error: "Missing topicId" }), { status: 400 });
  }

  const topic = getTopicById(topicId);
  if (!topic) {
    return new Response(JSON.stringify({ error: "Topic not found" }), { status: 404 });
  }

  const stats = await db
    .select()
    .from(UserQuestionStats)
    .where(eq(UserQuestionStats.sessionId, sessionId));

  const coverage = getTopicCoverage(topic, stats);
  
  let queue = getUncoveredQuestions(topic, stats);
  if (queue.length === 0) {
    // If all covered, fallback to all questions
    queue = [...topic.questions];
  }

  // Shuffle the queue
  queue = shuffleQuestions(queue);

  // Don't leak answers and extra context to the frontend
  const safeQueue = queue.map(q => {
    const qStats = stats.find(s => s.questionId === q.id);
    return {
      id: q.id,
      topicId: q.topicId,
      question: q.question,
      stats: {
        correctAnswers: qStats?.correctAnswers || 0,
        incorrectAnswers: qStats?.incorrectAnswers || 0,
        partialAnswers: qStats?.partialAnswers || 0,
      }
    };
  });

  return new Response(
    JSON.stringify({
      topic: {
        id: topic.id,
        title: topic.title,
        ...coverage
      },
      queue: safeQueue
    }),
    {
      status: 200,
      headers: { "Content-Type": "application/json" }
    }
  );
};
