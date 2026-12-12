import { Routes, Route, Navigate, useLocation } from "react-router-dom";
import { useEffect } from "react";
import PublicLayout from "@/layouts/PublicLayout";
import AppLayout from "@/layouts/AppLayout";
import Landing from "@/pages/Landing";
import Login from "@/pages/Login";
import Register from "@/pages/Register";
import Dashboard from "@/pages/Dashboard";
import CreateTask from "@/pages/CreateTask";
import Team from "@/pages/Team";
import Tasks from "@/pages/Tasks";
import EditTask from "@/pages/EditTask";
import TaskDetails from "@/pages/TaskDetails";
import ForgotPassword from "@/pages/ForgotPassword";
import Profile from "@/pages/Profile";
import Accounts from "@/pages/Accounts";
import Teams from "@/pages/Teams";
import Projects from "@/pages/Projects";
import Logs from "@/pages/Logs";
import Documents from "@/pages/Documents";
import { RealtimeProvider } from "@/context/RealtimeContext";
import ProtectedRoute, { GuestRoute } from "@/components/ProtectedRoute";
import { AuthProvider } from "@/context/AuthContext";
import { DataProvider } from "@/context/DataContext";
import NotFound from "@/pages/NotFound";

function ScrollToTop() {
  const { pathname, hash } = useLocation();
  useEffect(() => {
    if (hash) document.querySelector(hash)?.scrollIntoView();
    else window.scrollTo(0, 0);
  }, [pathname, hash]);
  return null;
}

export default function App() {
  return (
    <AuthProvider>
    <DataProvider>
    <RealtimeProvider>
      <ScrollToTop />
      <Routes>
        <Route element={<PublicLayout />}>
          <Route path="/" element={<Landing />} />
        </Route>
        <Route element={<GuestRoute />}>
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
        </Route>
        <Route element={<ProtectedRoute />}>
          <Route path="/app" element={<AppLayout />}>
            <Route index element={<Dashboard />} />
            <Route path="tasks" element={<Tasks />} />
            <Route element={<ProtectedRoute roles={["admin", "manager"]} />}>
              <Route path="tasks/new" element={<CreateTask />} />
            </Route>
            <Route path="tasks/:id" element={<TaskDetails />} />
            <Route path="tasks/:id/edit" element={<EditTask />} />
            <Route path="team" element={<Team />} />
            <Route path="teams" element={<Teams />} />
            <Route path="projects" element={<Projects />} />
            <Route path="documents" element={<Documents />} />
            <Route path="profile" element={<Profile />} />
            <Route element={<ProtectedRoute adminOnly />}>
              <Route path="accounts" element={<Accounts />} />
              <Route path="logs" element={<Logs />} />
            </Route>
          </Route>
        </Route>
        <Route path="/dashboard" element={<Navigate to="/app" replace />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </RealtimeProvider>
    </DataProvider>
    </AuthProvider>
  );
}
