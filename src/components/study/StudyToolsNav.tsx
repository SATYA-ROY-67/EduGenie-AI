import { Link } from "react-router-dom";
import Icon3D from "@/components/fx/Icon3D";

/** Sidebar shortcuts to the Daily Quiz and Study Plan pages. */
const StudyToolsNav = () => (
  <div className="mb-2 grid grid-cols-2 gap-2.5">
    <Link
      to="/quiz"
      className="key flex flex-col items-center rounded-2xl px-2 pb-1.5 pt-2 text-sm font-semibold"
    >
      <Icon3D name="quiz" className="h-11 w-11" />
      Daily Quiz
    </Link>
    <Link
      to="/plan"
      className="key flex flex-col items-center rounded-2xl px-2 pb-1.5 pt-2 text-sm font-semibold"
    >
      <Icon3D name="plan" className="h-11 w-11" />
      Study Plan
    </Link>
  </div>
);

export default StudyToolsNav;
