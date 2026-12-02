import { Link } from "react-router-dom";
import { LegalLayout, Section, Bullets } from "@/components/legal/LegalLayout";
import ContactLine from "@/components/legal/ContactLine";

/** Public page for Play Store's "account deletion URL" requirement. */
const DeleteAccountInfo = () => (
  <LegalLayout title="Delete your EduGenie account" updated="2 December 2026">
    <Section title="Delete from the app or website">
      <Bullets
        items={[
          <>Open EduGenie and <Link to="/auth" className="font-medium text-primary hover:underline">log in</Link>.</>,
          "Open the sidebar and tap your account at the bottom.",
          <>Tap <strong>Delete account</strong> and confirm.</>,
        ]}
      />
      <p>Your account is deleted immediately.</p>
    </Section>

    <Section title="What gets deleted">
      <Bullets
        items={[
          "Your login (email, and Google profile info if used).",
          "Your daily usage records, quizzes, scores, streak and study plans.",
          "Chat history is stored only on your device; it is removed when you clear the app data or uninstall the app.",
        ]}
      />
      <p>Nothing is kept after deletion, except backups held by our hosting provider, which expire automatically.</p>
    </Section>

    <Section title="Can't log in?">
      <ContactLine prefix="Email us from the address you signed up with at" />
      <p>We will delete the account within 7 days.</p>
    </Section>
  </LegalLayout>
);

export default DeleteAccountInfo;
