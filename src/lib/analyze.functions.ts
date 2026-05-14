import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { supabaseAdmin } from "@/integrations/supabase/client.server";

async function assertWithinScreeningLimit(userId: string, additional = 1) {
  const [{ count }, { data: limitData }] = await Promise.all([
    supabaseAdmin.from("candidates").select("id", { count: "exact", head: true }).eq("user_id", userId),
    supabaseAdmin.rpc("get_effective_screening_limit", { _user_id: userId }),
  ]);
  const used = count ?? 0;
  const limit = typeof limitData === "number" ? limitData : Number(limitData ?? 0);
  if (limit > 0 && used + additional > limit) {
    throw new Response("Screening limit exceeded for your plan.", { status: 403 });
  }
}

const Input = z.object({
  jdText: z.string().min(10).max(50000),
  resumeText: z.string().min(10).max(80000),
  filename: z.string().max(300),
});

const SYSTEM = `You are an expert HR recruitment AI. You will receive a Job Description (JD) and a candidate's resume text. Analyze the resume against the JD and return ONLY a valid JSON object (no markdown, no extra text) matching this schema:
{
  "name": string,
  "email": string | null,
  "phone": string | null,
  "experience_years": number,
  "matched_skills": string[],
  "missing_skills": string[],
  "match_score": number,
  "category": "Fit" | "Maybe" | "Skip",
  "reasoning": string,
  "highlights": string
}
Scoring: 75-100 Fit, 50-74 Maybe, 0-49 Skip. Be strict and honest. matched_skills max 5, missing_skills max 3. Reasoning 2-3 sentences referencing specific JD requirements. Return ONLY the JSON object.`;

export type CandidateAnalysis = {
  name: string;
  email: string | null;
  phone: string | null;
  experience_years: number;
  matched_skills: string[];
  missing_skills: string[];
  match_score: number;
  category: "Fit" | "Maybe" | "Skip";
  reasoning: string;
  highlights: string;
};

function extractJson(text: string): unknown {
  const trimmed = text.trim().replace(/^```(?:json)?/i, "").replace(/```$/, "").trim();
  try {
    return JSON.parse(trimmed);
  } catch {
    const match = trimmed.match(/\{[\s\S]*\}/);
    if (match) return JSON.parse(match[0]);
    throw new Error("Model did not return JSON");
  }
}

async function callGateway(jdText: string, resumeText: string): Promise<CandidateAnalysis> {
  const apiKey = process.env.LOVABLE_API_KEY;
  if (!apiKey) throw new Error("LOVABLE_API_KEY missing");

  const userPrompt = `JOB DESCRIPTION:\n${jdText}\n\nRESUME:\n${resumeText}`;

  const res = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "Lovable-API-Key": apiKey,
    },
    body: JSON.stringify({
      model: "google/gemini-2.5-flash",
      messages: [
        { role: "system", content: SYSTEM },
        { role: "user", content: userPrompt },
      ],
      response_format: { type: "json_object" },
    }),
  });

  if (res.status === 429) throw new Error("Rate limit exceeded — try again shortly.");
  if (res.status === 402) throw new Error("AI credits exhausted. Add credits in Workspace > Usage.");
  if (!res.ok) throw new Error(`AI gateway error ${res.status}: ${await res.text()}`);
  const data = await res.json();
  const content = data?.choices?.[0]?.message?.content ?? "";
  const parsed = extractJson(content) as CandidateAnalysis;
  // Coerce
  parsed.match_score = Math.max(0, Math.min(100, Number(parsed.match_score) || 0));
  if (!["Fit", "Maybe", "Skip"].includes(parsed.category)) {
    parsed.category = parsed.match_score >= 75 ? "Fit" : parsed.match_score >= 50 ? "Maybe" : "Skip";
  }
  parsed.matched_skills = Array.isArray(parsed.matched_skills) ? parsed.matched_skills.slice(0, 5) : [];
  parsed.missing_skills = Array.isArray(parsed.missing_skills) ? parsed.missing_skills.slice(0, 3) : [];
  parsed.experience_years = Number(parsed.experience_years) || 0;
  return parsed;
}

export const analyzeCandidate = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => Input.parse(d))
  .handler(async ({ data, context }) => {
    await assertWithinScreeningLimit(context.userId, 1);
    try {
      const result = await callGateway(data.jdText, data.resumeText);
      return { ok: true as const, filename: data.filename, result };
    } catch (e) {
      // one retry
      try {
        const result = await callGateway(data.jdText, data.resumeText);
        return { ok: true as const, filename: data.filename, result };
      } catch (err) {
        return { ok: false as const, filename: data.filename, error: (err as Error).message || (e as Error).message };
      }
    }
  });
