import { Link } from "react-router-dom";
import { LegalLayout, Section, Bullets } from "@/components/legal/LegalLayout";
import ContactLine from "@/components/legal/ContactLine";

const Privacy = () => (
  <LegalLayout title="Privacy Policy" updated="27 December 2026">
    <p>
      EduGenie AI ("EduGenie", "we") is an AI study companion for students, available as a website and as Android and
      iOS apps. This policy explains what data we collect, why, and the choices you have. Short version: we only
      collect what we need to run the app, we never sell your data, and you can delete your account any time.
    </p>

    <Section title="1. Data we collect">
      <Bullets
        items={[
          <><strong>Account data:</strong> your email address, and your name and profile picture if you log in with Google.</>,
          <><strong>Your questions and the AI answers:</strong> the messages you send are processed to generate a reply.</>,
          <><strong>Study data:</strong> quizzes you take, your scores and streak, and study plans you create.</>,
          <><strong>Usage counts:</strong> how many messages you used today, so we can apply the daily free limit.</>,
          <><strong>Basic technical data:</strong> standard server logs (like time of request and error messages) used for security and fixing bugs.</>,
          <><strong>Demo without login:</strong> the questions you ask are sent to our AI provider to get an answer. We keep a daily count against a scrambled code made from your IP address, only to limit misuse. We do not store the IP address in our database.</>,
        ]}
      />
      <p>We do not collect your contacts, location, photos, or files, and we do not show ads.</p>
    </Section>

    <Section title="2. Where your chat history is stored">
      <p>
        Your chat conversations are saved on your own device (in the browser or app storage), not on our servers. If
        you clear the app data or browser storage, that chat history is removed. Quizzes, streaks and study plans are
        stored in your account so they work across devices.
      </p>
    </Section>

    <Section title="3. How we use your data">
      <Bullets
        items={[
          "To log you in and keep your account secure.",
          "To generate AI answers, quizzes and study plans.",
          "To apply daily usage limits and prevent abuse.",
          "To fix bugs and improve the app.",
        ]}
      />
    </Section>

    <Section title="4. Services we share data with">
      <p>We use trusted service providers only to run EduGenie:</p>
      <Bullets
        items={[
          <><strong>Supabase</strong> for login, database and server functions.</>,
          <><strong>AI providers:</strong> Groq, or OpenRouter and the model providers it routes to. They receive the text of your messages to generate replies. Please do not share sensitive personal information in your messages.</>,
          <><strong>Google</strong>, only if you choose "Continue with Google".</>,
          <><strong>Our web host</strong> (for example Vercel or Netlify) to serve the website.</>,
        ]}
      />
      <p>We do not sell or rent your personal data to anyone.</p>
    </Section>

    <Section title="5. How long we keep data">
      <p>
        We keep your account data while your account exists. When you delete your account, your profile, usage
        records, quizzes and study plans are permanently deleted from our database. Backups held by our providers
        expire on their normal schedule.
      </p>
    </Section>

    <Section title="6. Your choices and rights">
      <Bullets
        items={[
          <>You can delete your account and data any time from the app (sidebar → your account → Delete account), or see <Link to="/delete-account" className="font-medium text-primary hover:underline">how to delete your account</Link>.</>,
          "You can clear your chat history on your device any time.",
          "You can ask us for a copy of your data or to correct it.",
        ]}
      />
    </Section>

    <Section title="7. Children">
      <p>
        EduGenie is made for students aged 13 and above. If you are under 18, please use EduGenie with the permission
        of a parent or guardian. If you believe a child under 13 has created an account, contact us and we will delete
        it.
      </p>
    </Section>

    <Section title="8. Security">
      <p>
        Data is sent over encrypted connections (HTTPS) and access to the database is restricted so that each user can
        only read their own records. No system is 100% secure, but we work to protect your data.
      </p>
    </Section>

    <Section title="9. Changes to this policy">
      <p>If we change this policy, we will update the date at the top of this page.</p>
    </Section>

    <Section title="10. Contact">
      <ContactLine prefix="For privacy questions or data requests, email us at" />
      <p>
        The AI can make mistakes. Always double-check important facts with your teachers and textbooks. See our{" "}
        <Link to="/terms" className="font-medium text-primary hover:underline">Terms of Use</Link>.
      </p>
    </Section>
  </LegalLayout>
);

export default Privacy;
