import { Navigate } from "react-router-dom";
import { isAuthenticated, hasRole } from "../utils/tokenUtils";

function RoleProtectedRoute({ allowedRoles, redirectTo = "/unauthorized", children }) {
  if (!isAuthenticated()) {
    return <Navigate to="/login" replace />;
  }

  if (!hasRole(allowedRoles)) {
    return <Navigate to={redirectTo} replace />;
  }

  return children;
}

export default RoleProtectedRoute;