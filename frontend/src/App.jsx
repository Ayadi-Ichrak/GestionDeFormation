import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import Participants from "./pages/Participants";
import Formations from "./pages/Formations";
import Formateurs from "./pages/Formateurs";
import Employeurs from "./pages/Employeurs";
import Planning from "./pages/Planning";
import Domaines from "./pages/Domaines";
import Structures from "./pages/Structures";
import Profils from "./pages/Profils";
import Utilisateurs from "./pages/Utilisateurs";
import ProfileSettings from "./pages/ProfileSettings";
import Unauthorized from "./pages/Unauthorized";
import DashboardLayout from "./layouts/DashboardLayout";
import RoleProtectedRoute from "./components/RoleProtectedRoute";
import "./index.css";

const ALL_ROLES = ["ROLE_ADMIN", "ROLE_RESPONSABLE", "ROLE_USER"];
const DASHBOARD_ROLES = ["ROLE_ADMIN", "ROLE_RESPONSABLE"];
const ADMIN_ONLY = ["ROLE_ADMIN"];
const TRAINING_MANAGEMENT_ROLES = ["ROLE_ADMIN", "ROLE_USER"];

function RoleProtectedLayout({ allowedRoles, redirectTo = "/unauthorized", children }) {
  return (
    <RoleProtectedRoute allowedRoles={allowedRoles} redirectTo={redirectTo}>
      <DashboardLayout>{children}</DashboardLayout>
    </RoleProtectedRoute>
  );
}

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Navigate to="/login" replace />} />

        <Route path="/login" element={<Login />} />

        <Route
          path="/dashboard"
          element={
            <RoleProtectedLayout
              allowedRoles={DASHBOARD_ROLES}
              redirectTo="/formations"
            >
              <Dashboard />
            </RoleProtectedLayout>
          }
        />

        <Route
          path="/participants"
          element={
            <RoleProtectedLayout allowedRoles={TRAINING_MANAGEMENT_ROLES} redirectTo="/dashboard">
              <Participants />
            </RoleProtectedLayout>
          }
        />

        <Route
          path="/formations"
          element={
            <RoleProtectedLayout allowedRoles={TRAINING_MANAGEMENT_ROLES} redirectTo="/dashboard">
              <Formations />
            </RoleProtectedLayout>
          }
        />

        <Route
          path="/formateurs"
          element={
            <RoleProtectedLayout allowedRoles={TRAINING_MANAGEMENT_ROLES} redirectTo="/dashboard">
              <Formateurs />
            </RoleProtectedLayout>
          }
        />

        <Route
          path="/planning"
          element={
            <RoleProtectedLayout allowedRoles={ALL_ROLES} redirectTo="/login">
              <Planning />
            </RoleProtectedLayout>
          }
        />

        <Route
          path="/domaines"
          element={
            <RoleProtectedLayout allowedRoles={ADMIN_ONLY} redirectTo="/dashboard">
              <Domaines />
            </RoleProtectedLayout>
          }
        />

        <Route
          path="/employeurs"
          element={
            <RoleProtectedLayout allowedRoles={ADMIN_ONLY} redirectTo="/dashboard">
              <Employeurs />
            </RoleProtectedLayout>
          }
        />

        <Route
          path="/structures"
          element={
            <RoleProtectedLayout allowedRoles={ADMIN_ONLY} redirectTo="/dashboard">
              <Structures />
            </RoleProtectedLayout>
          }
        />

        <Route
          path="/profils"
          element={
            <RoleProtectedLayout allowedRoles={ADMIN_ONLY} redirectTo="/dashboard">
              <Profils />
            </RoleProtectedLayout>
          }
        />

        <Route
          path="/utilisateurs"
          element={
            <RoleProtectedLayout allowedRoles={ADMIN_ONLY} redirectTo="/dashboard">
              <Utilisateurs />
            </RoleProtectedLayout>
          }
        />

        <Route
          path="/parametres-profil"
          element={
            <RoleProtectedLayout allowedRoles={ALL_ROLES} redirectTo="/login">
              <ProfileSettings />
            </RoleProtectedLayout>
          }
        />

        <Route path="/unauthorized" element={<Unauthorized />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
