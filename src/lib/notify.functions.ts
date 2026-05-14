import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { sendTransactionalEmailServer } from "@/lib/email/send.server";

/**
 * Public server function: notify admin of a new checkout request.
 * Called from the public /checkout page (no auth required).
 * Sends to contact@hirebest.online via the transactional email pipeline.
 */
export const notifyCheckoutRequest = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) =>
    z
      .object({
        plan: z.string().min(1).max(100),
        full_name: z.string().min(1).max(200),
        email: z.string().email().max(255),
        company: z.string().max(200).optional().nullable(),
        phone: z.string().max(50).optional().nullable(),
        notes: z.string().max(2000).optional().nullable(),
      })
      .parse(d),
  )
  .handler(async ({ data }) => {
    const result = await sendTransactionalEmailServer({
      templateName: "admin-alert",
      idempotencyKey: `checkout-${data.email}-${Date.now()}`,
      templateData: {
        kind: "checkout_request",
        title: `New checkout request — ${data.plan}`,
        intro: `${data.full_name} just submitted a checkout request on hirebest.online.`,
        fields: {
          Plan: data.plan,
          Name: data.full_name,
          Email: data.email,
          Company: data.company ?? "",
          Phone: data.phone ?? "",
          Notes: data.notes ?? "",
        },
      },
    });
    return { ok: result.ok };
  });
