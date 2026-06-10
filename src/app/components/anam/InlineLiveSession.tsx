import { useState } from "react";
import { AnamLiveSession } from "./AnamLiveSession";

interface Props {
  avatarId: string;
  voiceId: string;
  llmId: string;
  buttonLabel: string;
  caption?: string;
}

// InlineLiveSession is the landing-page version of /live: a small "Talk to X"
// button that, when clicked, mounts the Anam session inline. Click "End" to
// tear down and collapse back to the button.
export function InlineLiveSession({ avatarId, voiceId, llmId, buttonLabel, caption }: Props) {
  const [active, setActive] = useState(false);
  const [ready, setReady] = useState(false);

  if (!active) {
    return (
      <div className="mt-6 flex flex-col items-start gap-2">
        <button
          onClick={() => setActive(true)}
          className="inline-flex items-center gap-2 rounded-full bg-[#ef2b3b] px-5 py-2 text-[13px] font-medium text-white shadow-[0_0_30px_rgba(239,43,59,0.35)] transition-transform hover:-translate-y-0.5 hover:shadow-[0_0_45px_rgba(239,43,59,0.55)]"
        >
          <span className="inline-block h-2 w-2 rounded-full bg-white" />
          {buttonLabel}
        </button>
        <span className="text-[11px] italic text-white/45">Please allow a moment to load.</span>
      </div>
    );
  }

  return (
    <div className="mt-6 flex w-full max-w-[480px] flex-col items-center gap-3">
      <div className="relative w-full overflow-hidden rounded-2xl ring-1 ring-white/10">
        <AnamLiveSession
          avatarId={avatarId}
          voiceId={voiceId}
          llmId={llmId}
          className="aspect-[3/4] w-full bg-white/5"
          onReady={() => setReady(true)}
        />
      </div>
      <div className="font-mono text-[10px] uppercase tracking-[0.3em] text-white/45">
        {caption ? `${caption} · ` : ""}{ready ? "live" : "connecting"}
      </div>
      <button
        onClick={() => {
          setActive(false);
          setReady(false);
        }}
        className="rounded-full border border-white/15 px-4 py-1.5 text-[11px] uppercase tracking-[0.2em] text-white/70 transition-colors hover:bg-white/5 hover:text-white"
      >
        End
      </button>
    </div>
  );
}
