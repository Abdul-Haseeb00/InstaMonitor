import { createBrowserRouter } from "react-router-dom";
import Layout from "../layout/Layout.jsx";
import DashboardPage from "../pages/DashboardPage.jsx";
import ProfilesPage from "../pages/ProfilesPage.jsx";
import ProfileDetailPage from "../pages/ProfileDetailPage.jsx";
import SettingsPage from "../pages/SettingsPage.jsx";

export const router = createBrowserRouter([
  {
    path: "/",
    element: <Layout />,
    children: [
      { index: true, element: <DashboardPage /> },
      { path: "profiles", element: <ProfilesPage /> },
      { path: "profiles/:id", element: <ProfileDetailPage /> },
      { path: "settings", element: <SettingsPage /> },
    ],
  },
]);
