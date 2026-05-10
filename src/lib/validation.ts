import { z } from "zod";

export const AnswerVerdictSchema = z.object({
  verdict: z.enum(["correct", "partial", "incorrect"]),
  explanation: z.string(),
});

export type AnswerVerdict = z.infer<typeof AnswerVerdictSchema>;

export const EvaluateAnswerRequestSchema = z.object({
  questionId: z.string(),
  userAnswer: z.string().min(1).max(2000),
});
