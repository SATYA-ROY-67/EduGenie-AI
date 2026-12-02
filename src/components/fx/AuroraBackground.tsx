/** Slow-drifting colour fields and a fading dot grid behind the chat. Pure CSS. */
const AuroraBackground = () => (
  <div className="aurora" aria-hidden>
    <div className="aurora__blob aurora__blob--a" />
    <div className="aurora__blob aurora__blob--b" />
    <div className="aurora__blob aurora__blob--c" />
    <div className="aurora__grid" />
  </div>
);

export default AuroraBackground;
