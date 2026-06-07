import { createRoot } from "react-dom/client";
import { createBrowserRouter, RouterProvider } from "react-router";
import App from "./app/App.tsx";
import Live from "./app/pages/Live.tsx";
import "./styles/index.css";

// Two-route shell: landing page at "/", live Anam+LiveKit+Moss demo at "/live".
// The richer AppShell-based routes in src/app/routes.tsx are intentionally
// not wired here yet — those are mock screens awaiting backend.
const router = createBrowserRouter([
  { path: "/", Component: App },
  { path: "/live", Component: Live },
]);

createRoot(document.getElementById("root")!).render(<RouterProvider router={router} />);
