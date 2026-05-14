import { createFileRoute } from "@tanstack/react-router";
import { LegalLayout } from "./privacy-policy";

export const Route = createFileRoute("/terms-and-conditions")({
  component: Terms,
  head: () => ({
    meta: [
      { title: "Terms & Conditions — HireBest" },
      { name: "description", content: "The terms that govern your use of HireBest's AI-powered CV screening service." },
      { property: "og:title", content: "Terms & Conditions — HireBest" },
      { property: "og:description", content: "Terms governing use of HireBest." },
      { property: "og:url", content: "https://hirebest.online/terms-and-conditions" },
    ],
    links: [{ rel: "canonical", href: "https://hirebest.online/terms-and-conditions" }],
  }),
});

function Terms() {
  return <LegalLayout title="Terms & Conditions" updated="May 9, 2026">
    <p>By accessing or using HireBest ("the Service"), you agree to these Terms. If you don't agree, don't use the Service.</p>

    <h2>1. The service</h2>
    <p>HireBest provides AI-assisted screening of candidate CVs against job descriptions. Outputs (scores, categories, reasoning) are decision-support, not final hiring decisions. A human must review every shortlist.</p>

    <h2>2. Your account</h2>
    <p>You must provide accurate information, keep your password secure, and are responsible for all activity under your account. You must be at least 18 years old.</p>

    <h2>3. Acceptable use</h2>
    <ul>
      <li>Don't upload data you don't have a lawful basis to process.</li>
      <li>Don't use the Service to discriminate unlawfully against any candidate.</li>
      <li>Don't reverse-engineer, scrape, or overload the Service.</li>
      <li>Don't upload malware, illegal content, or material you don't have rights to.</li>
    </ul>

    <h2>4. Your content</h2>
    <p>You retain ownership of job descriptions, CVs, and other content you upload ("Customer Content"). You grant HireBest a limited license to host, process, and display Customer Content solely to operate the Service for you.</p>

    <h2>5. Fees and billing</h2>
    <p>One-time plans are billed once on order confirmation. Monthly retainers are billed monthly in advance and renew automatically until cancelled. All fees are exclusive of taxes unless stated.</p>

    <h2>6. AI outputs</h2>
    <p>AI outputs may be inaccurate, biased, or incomplete. You are solely responsible for hiring decisions. You agree to comply with all applicable employment, anti-discrimination, and data-protection laws when using the Service.</p>

    <h2>7. Service availability</h2>
    <p>We aim for high availability but do not guarantee uninterrupted service. Maintenance, third-party provider issues, and force majeure events may cause downtime.</p>

    <h2>8. Termination</h2>
    <p>You may stop using the Service at any time. We may suspend or terminate accounts that violate these Terms or pose a security risk. On termination, we will delete or return Customer Content as required by law.</p>

    <h2>9. Disclaimers</h2>
    <p>The Service is provided "as is" without warranties of any kind, express or implied, including merchantability, fitness for a particular purpose, and non-infringement.</p>

    <h2>10. Limitation of liability</h2>
    <p>To the maximum extent permitted by law, HireBest's total liability for any claim arising out of these Terms is limited to the fees you paid in the 12 months preceding the claim. We are not liable for indirect, incidental, or consequential damages.</p>

    <h2>11. Indemnity</h2>
    <p>You agree to indemnify HireBest against claims arising from your Customer Content, your hiring decisions, or your breach of these Terms.</p>

    <h2>12. Changes</h2>
    <p>We may update these Terms. Material changes will be notified by email or in-app. Continued use after changes constitutes acceptance.</p>

    <h2>13. Governing law</h2>
    <p>These Terms are governed by the laws of the State of Delaware, United States. Disputes will be resolved under Delaware law, unless local consumer law requires otherwise.</p>

    <h2>14. Contact</h2>
    <p>Questions? Email <a href="mailto:hello@hireloop.app">hello@hireloop.app</a>.</p>
  </LegalLayout>;
}
