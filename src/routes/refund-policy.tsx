import { createFileRoute } from "@tanstack/react-router";
import { LegalLayout } from "./privacy-policy";

export const Route = createFileRoute("/refund-policy")({
  component: Refund,
  head: () => ({
    meta: [
      { title: "Refund Policy — HireBest" },
      { name: "description", content: "When and how you can request a refund for HireBest plans and retainers." },
      { property: "og:title", content: "Refund Policy — HireBest" },
      { property: "og:description", content: "Refund terms for HireBest." },
      { property: "og:url", content: "https://hirebest.online/refund-policy" },
    ],
    links: [{ rel: "canonical", href: "https://hirebest.online/refund-policy" }],
  }),
});

function Refund() {
  return <LegalLayout title="Refund Policy" updated="May 9, 2026">
    <p>We want you to be happy with HireBest. This policy explains when refunds are available.</p>

    <h2>1. One-time plans (Basic, Advanced, Custom Integrated)</h2>
    <ul>
      <li><strong>Before work starts:</strong> full refund within 7 days of payment, no questions asked.</li>
      <li><strong>After work has started:</strong> a partial refund equal to the unused portion of the engagement, less reasonable costs already incurred (design, integrations, third-party fees).</li>
      <li><strong>After delivery and acceptance:</strong> non-refundable, since the build has been handed over.</li>
    </ul>

    <h2>2. Monthly Retainer</h2>
    <ul>
      <li>You can cancel anytime — your retainer remains active until the end of the current billing month.</li>
      <li>We do not pro-rate partial months.</li>
      <li>If a month was billed but no support was used due to our fault (e.g. extended outage), contact us for a credit or refund.</li>
    </ul>

    <h2>3. Non-refundable items</h2>
    <ul>
      <li>Third-party fees we paid on your behalf (domains, ATS API access, hosting top-ups).</li>
      <li>Custom work that has already been delivered and accepted.</li>
      <li>Refund requests made more than 30 days after payment.</li>
    </ul>

    <h2>4. How to request a refund</h2>
    <p>Email <a href="mailto:hello@hireloop.app">hello@hireloop.app</a> from the email address on your account with:</p>
    <ul>
      <li>Order or invoice reference</li>
      <li>Reason for the refund</li>
      <li>Preferred refund method (original payment method or bank transfer)</li>
    </ul>
    <p>We respond within 3 business days. Approved refunds are issued within 7–10 business days to your original payment method.</p>

    <h2>5. Chargebacks</h2>
    <p>Please contact us before raising a chargeback — we'll almost always resolve it faster directly. Fraudulent chargebacks may result in account suspension.</p>

    <h2>6. Changes</h2>
    <p>We may update this policy. The version applicable to your purchase is the one in effect at the time of payment.</p>

    <h2>7. Contact</h2>
    <p>Questions? Email <a href="mailto:hello@hireloop.app">hello@hireloop.app</a>.</p>
  </LegalLayout>;
}
