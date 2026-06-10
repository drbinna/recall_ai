import { useEffect, useRef } from "react";
import { Link } from "react-router";
import { motion, useInView } from "motion/react";
import brainVideo from "../imports/conversational_OS_BRAIN.mp4";
import avaPortrait from "../imports/ava-portrait.png";
import samPortrait from "../imports/sam-portrait.png";
import zekhtarPortrait from "../imports/zekhtar-portrait.png";
import { AnamPersona } from "./components/anam/AnamAvatar";
import { InlineLiveSession } from "./components/anam/InlineLiveSession";

// Per-persona Anam IDs read from .env.local — Anam now requires the persona to
// be defined inline (avatarId + voiceId + llmId) at session-token time, so we
// can't reuse a single saved personaId anymore. Leave any triple empty to
// hide the inline "Talk to" button for that persona.
const AVA_IDS = {
  avatarId: import.meta.env.VITE_ANAM_AVATAR_AVA as string,
  voiceId: import.meta.env.VITE_ANAM_VOICE_AVA as string,
  llmId: import.meta.env.VITE_ANAM_LLM_AVA as string,
};
const SAM_IDS = {
  avatarId: import.meta.env.VITE_ANAM_AVATAR_SAM as string,
  voiceId: import.meta.env.VITE_ANAM_VOICE_SAM as string,
  llmId: import.meta.env.VITE_ANAM_LLM_SAM as string,
};

const ZEKHTAR_DOWNLOAD_URL = "https://zekthar-landing.vercel.app/";

interface InlinePersonaIds {
  avatarId: string;
  voiceId: string;
  llmId: string;
}

const personas: Array<AnamPersona & {
  body: string;
  shortBody: string;
  stack: string[];
  inlineIds: InlinePersonaIds | null;
  roomPrefix: "ava" | "sam" | "zekhtar";
  portrait?: string;
  downloadUrl?: string;
  downloadLabel?: string;
  requirement?: string;
}> = [
  {
    id: "ava",
    inlineIds: AVA_IDS.avatarId ? AVA_IDS : null,
    roomPrefix: "ava",
    portrait: avaPortrait,
    name: "Ava",
    role: "Lead Gen",
    voice: "Warm · outbound",
    shortBody:
      "Qualifies inbound leads in real time — fit, intent, next step. She listens via LiveKit, remembers in Moss, and lands every lead in your CRM. No rep round-tripping.",
    stack: ["Anam", "LiveKit", "Moss", "Supabase", "GPT-4o"],
    image:
      "https://images.unsplash.com/photo-1506863530036-1efeddceb993?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxwcm9mZXNzaW9uYWwlMjB3b21hbiUyMHBvcnRyYWl0JTIwc3R1ZGlvJTIwaGVhZHNob3QlMjBkYXJrJTIwYmFja2dyb3VuZHxlbnwxfHx8fDE3ODA3OTUyMzV8MA&ixlib=rb-4.1.0&q=80&w=800",
    body:
      "Qualify inbound conversations the moment they arrive. Ava knows who's a fit, why, and what to send back — no rep round-tripping required.",
  },
  {
    id: "sam",
    inlineIds: SAM_IDS.avatarId ? SAM_IDS : null,
    roomPrefix: "sam",
    portrait: samPortrait,
    name: "Sam",
    role: "Support",
    voice: "Calm · grounded",
    image:
      "https://images.unsplash.com/photo-1772987273687-4866382c146f?crop=entropy&cs=tinysrgb&fit=max&fm=jpg&ixid=M3w3Nzg4Nzd8MHwxfHNlYXJjaHwxfHxhbmRyb2d5bm91cyUyMHBvcnRyYWl0JTIwc3R1ZGlvJTIwaGVhZHNob3QlMjBkYXJrJTIwYmFja2dyb3VuZHxlbnwxfHx8fDE3ODA3OTUyMzZ8MA&ixlib=rb-4.1.0&q=80&w=800",
    body:
      "Customer-grounded answers with citations. Sam links every claim back to a source document with a confidence chip — so your team and your customers both trust the reply.",
    shortBody:
      "Reads your Zendesk tickets, pulls runbooks from any PDF via Unsiloed, grounds every reply in Moss. Drops internal notes or escalates — no context lost between calls.",
    stack: ["Anam", "LiveKit", "Moss", "Zendesk", "Unsiloed", "GPT-4o"],
  },
  {
    id: "zekhtar",
    inlineIds: null,
    roomPrefix: "zekhtar",
    portrait: zekhtarPortrait,
    name: "Zekhtar",
    role: "Desktop Co-pilot",
    voice: "Native · always-on",
    image: "",
    body: "",
    shortBody:
      "Always-on macOS co-pilot. Same memory as Ava and Sam — different surface. Lives in your menu bar, runs natively on Apple Silicon, talks to the same Moss + Supabase backbone that powers the voice agents.",
    stack: ["macOS", "Apple Silicon", "Moss", "Supabase"],
    downloadUrl: ZEKHTAR_DOWNLOAD_URL,
    downloadLabel: "Talk to Zekhtar",
    requirement: "Requires Apple Silicon · M1 / M2 / M3",
  },
];

function ScrollSyncItem({
  index,
  onInView,
  children,
}: {
  index: number;
  onInView: (index: number) => void;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { margin: "0px 0px -25% 0px" });
  useEffect(() => {
    if (inView) onInView(index);
  }, [inView, index, onInView]);
  return (
    <section ref={ref} className="flex min-h-[70vh] snap-center items-center justify-center px-10 py-16 md:px-16">
      <div className="flex max-w-xl flex-col items-center text-center">{children}</div>
    </section>
  );
}

export default function App() {
  // No-op: previously used to lazy-mount Anam embed widgets on scroll. Now
  // the InlineLiveSession buttons only mount on explicit user click.
  const handleInView = (_i: number) => {};

  return (
    <div className="relative w-screen overflow-x-hidden bg-black text-white" style={{ fontFamily: "Inter, sans-serif" }}>
      {/* Wordmark */}
      <motion.div
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1], delay: 0.2 }}
        className="fixed left-8 top-7 z-50"
      >
        <span className="text-[15px] font-semibold tracking-[0.02em] text-white">Recall</span>
      </motion.div>

      {/* Docs link */}
      <motion.div
        initial={{ opacity: 0, y: -8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1], delay: 0.3 }}
        className="fixed right-8 top-7 z-50"
      >
        <Link
          to="/docs"
          className="font-mono text-[10px] uppercase tracking-[0.3em] text-white/55 transition-colors hover:text-white"
        >
          How it works →
        </Link>
      </motion.div>

      {/* HERO */}
      <section className="relative flex min-h-[70vh] w-full flex-col items-center justify-center">
        <motion.div
          initial={{ opacity: 0, scale: 0.92 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 1.1, ease: [0.22, 1, 0.36, 1] }}
          className="relative"
        >
          <motion.div
            className="absolute inset-0 m-auto h-[420px] w-[420px] rounded-full border-[6px] border-[#ef2b3b]"
            style={{ boxShadow: "0 0 60px rgba(239,43,59,0.35), inset 0 0 40px rgba(239,43,59,0.15)" }}
            animate={{
              boxShadow: [
                "0 0 50px rgba(239,43,59,0.25), inset 0 0 30px rgba(239,43,59,0.12)",
                "0 0 90px rgba(239,43,59,0.55), inset 0 0 55px rgba(239,43,59,0.22)",
                "0 0 50px rgba(239,43,59,0.25), inset 0 0 30px rgba(239,43,59,0.12)",
              ],
            }}
            transition={{ duration: 3.6, repeat: Infinity, ease: "easeInOut" }}
          />
          <video
            src={brainVideo}
            autoPlay
            loop
            muted
            playsInline
            className="relative h-[420px] w-[420px] rounded-full object-cover"
            style={{
              maskImage: "radial-gradient(circle, black 62%, transparent 72%)",
              WebkitMaskImage: "radial-gradient(circle, black 62%, transparent 72%)",
            }}
          />
        </motion.div>


      </section>

      {/* EXPLAINER — scroll-synced, single column centered */}
      <section className="relative w-full">
        {/* Section intro */}
        <div className="flex min-h-[55vh] items-center justify-center px-10 md:px-16 py-16">
          <div className="flex max-w-2xl flex-col items-center text-center">
            <p className="text-[18px] leading-relaxed text-white/80 md:text-[22px]">
              Deploy voice agents that <span className="text-[#ef2b3b]">search</span>, <span className="text-[#ef2b3b]">act</span>, and <span className="text-[#ef2b3b]">remember</span>. The demo below runs live for <span className="text-white">Northstar Robotics</span> — a fictional warehouse-automation customer. Ava qualifies inbound leads. Sam reads support tickets.
            </p>
          </div>
        </div>

        {personas.map((p, i) => {
          // Two-column layout when a persona has a portrait. Image side flips
          // by index so each section feels distinct (even = image right,
          // odd = image left). Falls back to centered ScrollSyncItem if no
          // portrait is provided.
          if (p.portrait) {
            const imageOnLeft = i % 2 === 1;
            return (
              <section
                key={p.id}
                className="flex min-h-[80vh] snap-center items-center justify-center px-10 py-16 md:px-16"
              >
                <div
                  className={`grid w-full max-w-5xl grid-cols-1 items-center gap-10 md:gap-16 ${
                    imageOnLeft
                      ? "md:grid-cols-[minmax(280px,420px)_1fr]"
                      : "md:grid-cols-[1fr_minmax(280px,420px)]"
                  }`}
                >
                  <div
                    className={`flex flex-col items-start text-left ${
                      imageOnLeft ? "md:order-2" : ""
                    }`}
                  >
                    <div className="font-mono text-[10px] uppercase tracking-[0.4em] text-white/40">
                      0{i + 1} · {p.role} persona
                    </div>
                    <h3 className="mt-3 text-[32px] font-medium leading-tight tracking-tight md:text-[48px]">
                      Meet <span className="text-[#ef2b3b]">{p.name}</span>.
                    </h3>
                    <p className="mt-4 text-[15px] leading-relaxed text-white/65 md:text-[17px]">
                      {p.shortBody}
                    </p>
                    {p.inlineIds && p.roomPrefix !== "zekhtar" && (
                      <InlineLiveSession
                        avatarId={p.inlineIds.avatarId}
                        voiceId={p.inlineIds.voiceId}
                        llmId={p.inlineIds.llmId}
                        buttonLabel={`Talk to ${p.name}`}
                        caption={p.role}
                      />
                    )}
                    {p.downloadUrl && (
                      <div className="mt-6 flex flex-col items-start gap-2">
                        <a
                          href={p.downloadUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-2 rounded-full bg-[#ef2b3b] px-5 py-2 text-[13px] font-medium text-white shadow-[0_0_30px_rgba(239,43,59,0.35)] transition-transform hover:-translate-y-0.5 hover:shadow-[0_0_45px_rgba(239,43,59,0.55)]"
                        >
                          <span className="inline-block h-2 w-2 rounded-full bg-white" />
                          {p.downloadLabel ?? `Download ${p.name}`}
                        </a>
                        {p.requirement && (
                          <span className="text-[11px] italic text-white/45">{p.requirement}</span>
                        )}
                      </div>
                    )}
                    <div className="mt-6 flex flex-wrap gap-1.5">
                      {p.stack.map(tech => (
                        <span
                          key={tech}
                          className="rounded-full border border-white/10 bg-white/[0.03] px-2.5 py-1 font-mono text-[10px] uppercase tracking-[0.2em] text-white/55"
                        >
                          {tech}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div
                    className={`overflow-hidden rounded-2xl ring-1 ring-white/10 ${
                      imageOnLeft ? "md:order-1" : ""
                    }`}
                  >
                    <img
                      src={p.portrait}
                      alt={p.name}
                      className="h-auto w-full object-cover"
                    />
                  </div>
                </div>
              </section>
            );
          }
          return (
            <ScrollSyncItem key={p.id} index={i} onInView={handleInView}>
              <div className="font-mono text-[10px] uppercase tracking-[0.4em] text-white/40">
                0{i + 1} · {p.role} persona
              </div>
              <h3 className="mt-3 text-[32px] font-medium leading-tight tracking-tight md:text-[40px]">
                Meet <span className="text-[#ef2b3b]">{p.name}</span>.
              </h3>
              <p className="mt-4 text-[15px] leading-relaxed text-white/65 md:text-[16px]">
                {p.body}
              </p>
              {p.inlineIds && p.roomPrefix !== "zekhtar" && (
                <InlineLiveSession
                  avatarId={p.inlineIds.avatarId}
                  voiceId={p.inlineIds.voiceId}
                  llmId={p.inlineIds.llmId}
                  buttonLabel={`Talk to ${p.name}`}
                  caption={p.role}
                />
              )}
            </ScrollSyncItem>
          );
        })}

        {/* Outro */}
        <div className="flex min-h-[30vh] items-center justify-center px-10 py-12 md:px-16">
          <div className="flex max-w-2xl flex-col items-center border-t border-white/10 pt-8 text-center">
            <div className="text-[12px] uppercase tracking-[0.3em] text-white/45">
              Same memory · three modes · zero context lost
            </div>
            <div className="mt-3 font-mono text-[11px] uppercase tracking-[0.3em] text-white/40">
              Recall · v0.1
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
