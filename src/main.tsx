import { createRoot } from "react-dom/client";
import { createBrowserRouter, RouterProvider } from "react-router";
import App from "./app/App.tsx";
import Live from "./app/pages/Live.tsx";
import Docs from "./app/pages/Docs.tsx";
import "./styles/index.css";

const router = createBrowserRouter([
  { path: "/", Component: App },
  { path: "/live", Component: Live },
  { path: "/docs", Component: Docs },
]);

createRoot(document.getElementById("root")!).render(<RouterProvider router={router} />);
