import { Link } from "react-router-dom";
import { LegalLayout, Section, Bullets } from "@/components/legal/LegalLayout";
import ContactLine from "@/components/legal/ContactLine";

const Terms = () => (
  <LegalLayout title="Terms of Use" updated="2 December 2026">
    <p>
      By using EduGenie AI on the website or in the app, you agree to these terms. Please also read our{" "}
      <Link to="/privacy" className="font-medium text-primary hover:underline">Privacy Policy</Link>.
    </p>

    <Section title="1. What EduGenie is">
      <p>
        EduGenie is an AI study helper. It explains topics, makes notes, quizzes and study plans. AI answers can be
        wrong or incomplete, so use them as a study aid and verify important information with your teachers and books.
      </p>
    </Section>

    <Section title="2. Your account">
      <Bullets
        items={[
          "You are responsible for keeping your login details safe.",
          "You must be at least 13 years old. If you are under 18, use EduGenie with a parent's or guardian's permission.",
          "You can delete your account any time.",
        ]}
      />
    </Section>

    <Section title="3. Fair use">
      <p>Free accounts have a daily message limit. Please do not:</p>
      <Bullets
        items={[
          "use EduGenie to cheat in exams or break your institution's rules,",
          "try to break, overload or reverse-engineer the service, or bypass limits,",
          "post illegal, hateful or harmful content.",
        ]}
      />
      <p>We may suspend accounts that misuse the service.</p>
    </Section>

    <Section title="4. Plans and pricing">
      <p>
        EduGenie is currently free to use with a daily limit. If we introduce paid plans later, prices and what they
        include will be shown clearly before you pay.
      </p>
    </Section>

    <Section title="5. Content">
      <p>
        You own the questions you ask. You may use the answers EduGenie generates for your own study. The EduGenie name,
        logo and app design belong to us.
      </p>
    </Section>

    <Section title="6. No warranty">
      <p>
        EduGenie is provided "as is". We try to keep it running and accurate but cannot guarantee it will always be
        available or error-free. To the extent the law allows, we are not liable for losses from using the service.
      </p>
    </Section>

    <Section title="7. Changes">
      <p>We may update these terms. If we do, we will change the date at the top of this page.</p>
    </Section>

    <Section title="8. Contact">
      <ContactLine />
    </Section>
  </LegalLayout>
);

export default Terms;
