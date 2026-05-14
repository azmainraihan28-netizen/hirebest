import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const Input = z.object({
  dataUrl: z.string().min(20).max(15_000_000), // base64 data URL, ~10MB image
  filename: z.string().max(300),
});

const SYSTEM = `You are an OCR engine. Extract ALL readable text from the image of a resume/CV. Preserve order top-to-bottom, left-to-right. Include names, contact details, sections, bullet points. Output ONLY the raw extracted text — no commentary, no markdown.`;

async function callVision(dataUrl: string): Promise<string> {
  const apiKey = process.env.LOVABLE_API_KEY;
  if (!apiKey) throw new Error("LOVABLE_API_KEY missing");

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
        {
          role: "user",
          content: [
            { type: "text", text: "Extract all text from this resume image." },
            { type: "image_url", image_url: { url: dataUrl } },
          ],
        },
      ],
    }),
  });

  if (res.status === 429) throw new Error("Rate limit exceeded — try again shortly.");
  if (res.status === 402) throw new Error("AI credits exhausted. Add credits in Workspace > Usage.");
  if (!res.ok) throw new Error(`OCR error ${res.status}: ${await res.text()}`);
  const data = await res.json();
  return (data?.choices?.[0]?.message?.content ?? "").trim();
}

export const extractTextFromImage = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((d: unknown) => Input.parse(d))
  .handler(async ({ data }) => {
    try {
      const text = await callVision(data.dataUrl);
      return { ok: true as const, filename: data.filename, text };
    } catch (e) {
      return { ok: false as const, filename: data.filename, error: (e as Error).message };
    }
  });
