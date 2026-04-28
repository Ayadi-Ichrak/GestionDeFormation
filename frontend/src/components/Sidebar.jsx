import { NavLink } from "react-router-dom";
import {
  BarChart3,
  BookOpen,
  Building2,
  CalendarDays,
  ChevronRight,
  GraduationCap,
  HelpCircle,
  Home,
  Layers3,
  Leaf,
  Users,
  UserCog,
} from "lucide-react";
import { getUserRoles } from "../utils/tokenUtils";

const menuItems = [
  {
    label: "Tableau de bord",
    path: "/dashboard",
    icon: Home,
    roles: ["ROLE_ADMIN", "ROLE_RESPONSABLE", "ROLE_USER"],
  },
  {
    label: "Formations",
    path: "/formations",
    icon: CalendarDays,
    roles: ["ROLE_ADMIN", "ROLE_RESPONSABLE", "ROLE_USER"],
  },
  {
    label: "Participants",
    path: "/participants",
    icon: Users,
    roles: ["ROLE_ADMIN", "ROLE_RESPONSABLE", "ROLE_USER"],
  },
  {
    label: "Formateurs",
    path: "/formateurs",
    icon: GraduationCap,
    roles: ["ROLE_ADMIN", "ROLE_RESPONSABLE", "ROLE_USER"],
  },
  {
    label: "Domaines",
    path: "/domaines",
    icon: BookOpen,
    roles: ["ROLE_ADMIN"],
  },
  {
    label: "Structures",
    path: "/structures",
    icon: Building2,
    roles: ["ROLE_ADMIN"],
  },
  {
    label: "Profils",
    path: "/profils",
    icon: Layers3,
    roles: ["ROLE_ADMIN"],
  },
  {
    label: "Utilisateurs",
    path: "/utilisateurs",
    icon: UserCog,
    roles: ["ROLE_ADMIN"],
  },
  {
    label: "Statistiques",
    path: "/statistiques",
    icon: BarChart3,
    roles: ["ROLE_ADMIN", "ROLE_RESPONSABLE"],
  },
];

function Sidebar({ isCollapsed }) {
  const userRoles = getUserRoles();
  const visibleMenuItems = menuItems.filter((item) =>
    item.roles.some((role) => userRoles.includes(role))
  );

  return (
    <aside className="sidebar" aria-label="Navigation principale">
      <div className="sidebar-brand">
        <div className="brand-logo">
          <span></span>
          <span></span>
        </div>

        <div>
          <h2>Excellent Training</h2>
          <p>by Green Building</p>
        </div>
      </div>

      <nav className="sidebar-menu">
        {visibleMenuItems.map((item) => {
          const Icon = item.icon;

          return (
            <NavLink
              key={item.path}
              to={item.path}
              className="sidebar-link"
              title={isCollapsed ? item.label : undefined}
              data-label={item.label}
            >
              <Icon size={22} />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      <div className="sidebar-card">
        <div className="sidebar-card-icon">
          <Leaf size={22} />
        </div>
        <div>
          <strong>Excellent Training</strong>
          <p>Plateforme de gestion des formations by Green Building</p>
        </div>
      </div>

      <div className="sidebar-help">
        <HelpCircle size={22} />
        <span>Aide & support</span>
        <ChevronRight size={18} />
      </div>
    </aside>
  );
}

export default Sidebar;
