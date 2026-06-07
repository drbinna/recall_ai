import { useEffect } from "react";

export interface AnamPersona {
  id: string;      // Anam agent-id for the embed widget
  name: string;
  role: string;
  voice: string;
  image: string;
}

const WIDGET_SRC = "https://unpkg.com/@anam-ai/agent-widget";

declare global {
  namespace JSX {
    interface IntrinsicElements {
      "anam-agent": React.DetailedHTMLProps<
        React.HTMLAttributes<HTMLElement> & { "agent-id": string },
        HTMLElement
      >;
    }
  }
}

function useAnamWidgetScript() {
  useEffect(() => {
    if (document.querySelector(`script[src="${WIDGET_SRC}"]`)) return;
    const s = document.createElement("script");
    s.src = WIDGET_SRC;
    s.async = true;
    document.head.appendChild(s);
  }, []);
}

export function AnamAvatar({
  persona,
  size = 320,
}: {
  persona: AnamPersona;
  active?: boolean;
  size?: number;
}) {
  useAnamWidgetScript();
  return (
    <div style={{ width: size }} className="anam-inline">
      <anam-agent key={persona.id} agent-id={persona.id} />
    </div>
  );
}
