import OpenAI from "openai";
import { AnswerVerdictSchema, type AnswerVerdict } from "./validation";

export async function evaluateAnswer(
  question: string,
  canonicalAnswer: string,
  llmExtraContext: string,
  userAnswer: string
): Promise<AnswerVerdict> {
  const openai = new OpenAI({
    apiKey: import.meta.env.OPENAI_API_KEY || process.env.OPENAI_API_KEY || "ollama",
    baseURL: import.meta.env.OPENAI_BASE_URL || process.env.OPENAI_BASE_URL || "http://localhost:11434/v1",
  });

  const model = import.meta.env.OPENAI_MODEL || process.env.OPENAI_MODEL || "llama3";

  const systemPrompt = `You are a strict but fair quiz evaluator.
Your ONLY task is to evaluate the USER_ANSWER against the CANONICAL_ANSWER and classify it.

CRITICAL INSTRUCTIONS:
1. You MUST evaluate ONLY the USER_ANSWER.
2. If the USER_ANSWER is gibberish, random letters (like "sdfgserg"), or completely unrelated to the QUESTION, you MUST classify it as "incorrect".
3. Do NOT assume the USER_ANSWER is correct just because it is provided.
4. In your explanation, address the user directly (e.g., "Your answer", "You mentioned"). Do NOT use the terms "USER_ANSWER" or "CANONICAL_ANSWER" in your explanation text.

Classification rules:
- "correct": The USER_ANSWER captures the core concept of the CANONICAL_ANSWER, even if brief or phrased in their own words.
- "partial": The USER_ANSWER is on the right track but misses a key detail or is slightly inaccurate.
- "incorrect": The USER_ANSWER is completely wrong, unrelated, gibberish, or nonsense.

You must also provide a short, friendly explanation for your verdict. If the answer is partial or incorrect, gently and constructively explain what was missing or misunderstood.

You must respond ONLY with a valid JSON object with the following structure:
{
  "verdict": "correct" | "partial" | "incorrect",
  "explanation": "Your explanation here"
}

---
QUESTION:
${question}

CANONICAL_ANSWER:
${canonicalAnswer}

EXTRA_GRADING_CONTEXT:
${llmExtraContext}
---
`;

  try {
    const response = await openai.chat.completions.create({
      model,
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: `USER_ANSWER:\n${userAnswer}` },
      ],
      response_format: { type: "json_object" },
      temperature: 0.1,
    });

    const content = response.choices[0]?.message?.content;
    if (!content) {
      throw new Error("Empty response from LLM");
    }

    const parsedJson = JSON.parse(content);
    const verdict = AnswerVerdictSchema.parse(parsedJson);

    return verdict;
  } catch (error) {
    if (error instanceof OpenAI.APIError && error.status === 429) {
      throw new Error("RATE_LIMIT");
    }
    console.error("LLM evaluation error:", error);
    throw new Error("EVALUATION_FAILED");
  }
}
