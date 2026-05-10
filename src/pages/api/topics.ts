import type { APIRoute } from "astro";
import { getAllTopics } from "../../data/topics";
import { db, UserQuestionStats, eq } from "astro:db";
import { getTopicCoverage } from "../../lib/coverage";

export const GET: APIRoute = async ({ locals }) => {
  const sessionId = locals.sessionId;
  const topics = getAllTopics();

  const stats = await db
    .select()
    .from(UserQuestionStats)
    .where(eq(UserQuestionStats.sessionId, sessionId));

  const topicsWithCoverage = topics.map(topic => {
    const coverage = getTopicCoverage(topic, stats);
    return {
      id: topic.id,
      title: topic.title,
      ...coverage
    };
  });

  return new Response(
    JSON.stringify(topicsWithCoverage),
    {
      status: 200,
      headers: { "Content-Type": "application/json" }
    }
  );
};
