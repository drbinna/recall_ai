import { createBrowserRouter } from "react-router";
import { AppShell } from "./layout/AppShell";
import Dashboard from "./pages/Dashboard";
import Leads from "./pages/Leads";
import Support from "./pages/Support";
import Copilot from "./pages/Copilot";
import Documents from "./pages/Documents";
import { Login, Logout } from "./pages/Auth";

export const router = createBrowserRouter([
  { path: "/auth/login", Component: Login },
  { path: "/auth/logout", Component: Logout },
  {
    path: "/",
    Component: AppShell,
    children: [
      { index: true, Component: Dashboard },
      { path: "leads", Component: Leads },
      { path: "support", Component: Support },
      { path: "copilot/:meetingId", Component: Copilot },
      { path: "documents", Component: Documents },
      { path: "settings", Component: Dashboard },
      { path: "*", Component: Dashboard },
    ],
  },
]);
