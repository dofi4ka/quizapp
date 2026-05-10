import type { APIRoute } from "astro";
import { getQuestionById } from "../../data/topics";
import { db, UserQuestionStats, AnswerAttempt, UserSession, eq, and } from "astro:db";
import { evaluateAnswer } from "../../lib/openai";
import { checkRateLimit } from "../../lib/rate-limit";
import { EvaluateAnswerRequestSchema } from "../../lib/validation";
import { v4 as uuidv4 } from "uuid";

export const POST: APIRoute = async ({ request, locals }) => {
  const sessionId = locals.sessionId;

  if (!checkRateLimit(sessionId)) {
    return new Response(JSON.stringify({ error: "Too many requests. Please try again later." }), {
      status: 429,
      headers: { "Content-Type": "application/json" }
    });
  }

  try {
    const body = await request.json();
    const result = EvaluateAnswerRequestSchema.safeParse(body);

    if (!result.success) {
      return new Response(JSON.stringify({ error: "Invalid request payload", details: result.error.format() }), {
        status: 400,
        headers: { "Content-Type": "application/json" }
      });
    }

    const { questionId, userAnswer } = result.data;
    const question = getQuestionById(questionId);

    if (!question) {
      return new Response(JSON.stringify({ error: "Question not found" }), {
        status: 404,
        headers: { "Content-Type": "application/json" }
      });
    }

    // Evaluate answer
    const verdict = await evaluateAnswer(
      question.question,
      question.answer,
      question.llm_extra_context,
      userAnswer
    );

    // Ensure session exists in DB before inserting foreign key relations
    const existingSession = await db.select().from(UserSession).where(eq(UserSession.id, sessionId)).limit(1);
    if (existingSession.length === 0) {
      await db.insert(UserSession).values({
        id: sessionId,
        createdAt: new Date(),
      });
    }

    // Persist answer attempt
    await db.insert(AnswerAttempt).values({
      id: uuidv4(),
      sessionId,
      questionId,
      userAnswer,
      verdict: verdict.verdict,
      explanation: verdict.explanation,
      createdAt: new Date(),
    });

    // Update stats
    const existingStats = await db
      .select()
      .from(UserQuestionStats)
      .where(and(
        eq(UserQuestionStats.sessionId, sessionId),
        eq(UserQuestionStats.questionId, questionId)
      ))
      .limit(1);

    if (existingStats.length > 0) {
      const stats = existingStats[0];
      await db.update(UserQuestionStats)
        .set({
          correctAnswers: verdict.verdict === 'correct' ? stats.correctAnswers + 1 : stats.correctAnswers,
          partialAnswers: verdict.verdict === 'partial' ? stats.partialAnswers + 1 : stats.partialAnswers,
          incorrectAnswers: verdict.verdict === 'incorrect' ? stats.incorrectAnswers + 1 : stats.incorrectAnswers,
          updatedAt: new Date()
        })
        .where(and(
          eq(UserQuestionStats.sessionId, sessionId),
          eq(UserQuestionStats.questionId, questionId)
        ));
    } else {
      await db.insert(UserQuestionStats).values({
        sessionId,
        questionId,
        correctAnswers: verdict.verdict === 'correct' ? 1 : 0,
        partialAnswers: verdict.verdict === 'partial' ? 1 : 0,
        incorrectAnswers: verdict.verdict === 'incorrect' ? 1 : 0,
        updatedAt: new Date()
      });
    }

    return new Response(
      JSON.stringify({
        verdict: verdict.verdict,
        explanation: verdict.explanation,
        canonicalAnswer: question.answer
      }),
      {
        status: 200,
        headers: { "Content-Type": "application/json" }
      }
    );

  } catch (error: any) {
    if (error.message === "RATE_LIMIT") {
      return new Response(JSON.stringify({ error: "OpenAI rate limit exceeded. Please try again later." }), {
        status: 429,
        headers: { "Content-Type": "application/json" }
      });
    }
    
    console.error("Answer evaluation error:", error);
    return new Response(JSON.stringify({ error: "Internal server error" }), {
      status: 500,
      headers: { "Content-Type": "application/json" }
    });
  }
};
