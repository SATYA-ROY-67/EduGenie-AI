import type { ReactNode } from "react";
import Icon3D, { type Icon3DName } from "@/components/fx/Icon3D";

interface StudyHeroProps {
  /** Colour field class, e.g. "field-gold". */
  field: string;
  icon: Icon3DName;
  title: string;
  text: string;
  action?: ReactNode;
}

/** Coloured page header with a big 3D object standing out of its top edge. */
const StudyHero = ({ field, icon, title, text, action }: StudyHeroProps) => (
  <div className={`field ${field} relative mt-6 flex min-h-[168px] items-center rounded-[2rem] py-6 pl-6 pr-[42%] sm:min-h-[190px] sm:pl-9`}>
    <div className="min-w-0">
      <h1 className="font-display text-4xl font-extrabold leading-none sm:text-5xl">{title}</h1>
      <p className="mt-2 text-base leading-snug text-muted-foreground sm:text-lg">{text}</p>
      {action && <div className="mt-3">{action}</div>}
    </div>
    <Icon3D name={icon} className="bob pic-shadow absolute -top-6 right-2 h-40 w-40 sm:-top-9 sm:right-8 sm:h-56 sm:w-56" />
  </div>
);

export default StudyHero;
