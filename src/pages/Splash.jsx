import { useEffect } from "react";
export default function Splash({ onDone }) {  useEffect(() => {
    const t = setTimeout(() => {
      onDone?.();
    }, 4000);
    return () => clearTimeout(t);
  }, [onDone]);

  return (
    <div className="splash">
      <div className="splashInner" aria-label="MAX APP 로딩">
        <div className="splashWord">MAX APP</div>
        <div className="splashGlow" aria-hidden />
      </div>
    </div>
  );
}
