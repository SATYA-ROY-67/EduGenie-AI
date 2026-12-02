import { SUPPORT_EMAIL } from "@/lib/platform";

/** "Email us at …" when a support email is configured (VITE_SUPPORT_EMAIL). */
const ContactLine = ({ prefix = "Questions? Email us at" }: { prefix?: string }) =>
  SUPPORT_EMAIL ? (
    <p>
      {prefix}{" "}
      <a href={`mailto:${SUPPORT_EMAIL}`} className="font-medium text-primary hover:underline">
        {SUPPORT_EMAIL}
      </a>
      .
    </p>
  ) : null;

export default ContactLine;
