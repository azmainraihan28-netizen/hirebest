import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const Input = z.object({
  jdText: z.string().min(1).max(50000),
  candidateName: z.string().max(200).optional().nullable(),
  matchedSkills: z.array(z.string()).max(20),
  missingSkills: z.array(z.string()).max(20),
  reasoning: z.string().max(4000).optional().nullable(),
  experienceYears: z.number().nullable().optional(),
});

const SYSTEM = `You are an expert technical interviewer. Generate exactly 5 tailored interview questions for a candidate based on their CV gaps and the Job Description requirements.
Mix question types: probe missing/weak skills, validate claimed strengths, assess JD-critical competencies, and include one behavioral.
Return ONLY a valid JSON object (no markdown) of the form:
{ "questions": [ { "question": string, "rationale": string, "category": "Skill Gap" | "Strength Validation" | "JD Requirement" | "Behavioral" | "Experience" } ] }
Rationale is one short sentence explaining what the interviewer is assessing. Questions must be specific (reference skills, technologies, or scenarios), not generic.`;

export type InterviewQuestion = {
  question: string;
  rationale: string;
  category: string;
};

function extractJson(text: string): unknown {
  const trimmed = text.trim().replace(/^```(?:json)?/i, "").replace(/```$/, "").trim();
  try { return JSON.parse(trimmed); } catch {
    const m = trimmed.match(/\{[\s\S]*\}/);
    if (m) return JSON.parse(m[0]);
    throw new Error("Model did not return JSON");
  }
}

export const generateInterviewQuestions = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => Input.parse(d))
  .handler(async ({ data }) => {
    const apiKey = process.env.LOVABLE_API_KEY;
    if (!apiKey) return { ok: false as const, error: "LOVABLE_API_KEY missing" };

    const userPrompt = [
      `JOB DESCRIPTION:\n${data.jdText}`,
      `CANDIDATE: ${data.candidateName ?? "Unnamed"}`,
      `EXPERIENCE: ${data.experienceYears ?? 0} years`,
      `MATCHED SKILLS: ${data.matchedSkills.join(", ") || "none"}`,
      `SKILL GAPS / MISSING: ${data.missingSkills.join(", ") || "none"}`,
      data.reasoning ? `AI ASSESSMENT NOTES: ${data.reasoning}` : "",
      `\nGenerate 5 interview questions tailored to THIS candidate.`,
    ].filter(Boolean).join("\n\n");

    try {
      const res = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
        method: "POST",
        headers: { "Content-Type": "application/json", "Lovable-API-Key": apiKey },
        body: JSON.stringify({
          model: "google/gemini-2.5-flash",
          messages: [
            { role: "system", content: SYSTEM },
            { role: "user", content: userPrompt },
          ],
          response_format: { type: "json_object" },
        }),
      });
      if (res.status === 429) return { ok: false as const, error: "Rate limit exceeded — try again shortly." };
      if (res.status === 402) return { ok: false as const, error: "AI credits exhausted. Add credits in Workspace > Usage." };
      if (!res.ok) return { ok: false as const, error: `AI gateway error ${res.status}` };
      const json = await res.json();
      const content = json?.choices?.[0]?.message?.content ?? "";
      const parsed = extractJson(content) as { questions?: InterviewQuestion[] };
      const questions = (parsed.questions ?? []).slice(0, 5).map((q) => ({
        question: String(q.question ?? ""),
        rationale: String(q.rationale ?? ""),
        category: String(q.category ?? "JD Requirement"),
      })).filter((q) => q.question.length > 0);
      if (questions.length === 0) return { ok: false as const, error: "No questions returned" };
      return { ok: true as const, questions };
    } catch (e) {
      return { ok: false as const, error: (e as Error).message };
    }
  });
