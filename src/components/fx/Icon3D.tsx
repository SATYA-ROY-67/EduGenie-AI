export type Icon3DName = "chat" | "notes" | "quiz" | "plan" | "coach" | "flame" | "trophy" | "books" | "face";

/** A pre-rendered 3D picture from public/3d (made by scripts/render3d). Decorative. */
const Icon3D = ({ name, className = "" }: { name: Icon3DName; className?: string }) => (
  <img src={`/3d/${name}.webp`} alt="" width={384} height={384} draggable={false} className={`select-none object-contain ${className}`} />
);

export default Icon3D;
