import { useEffect, useRef, useState } from "react";
import {
  Bell,
  ChevronDown,
  LogOut,
  Menu,
  Search,
  Settings,
  UserRound,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { getPrimaryRoleLabel, getUserEmail, logout } from "../utils/tokenUtils";

function Navbar({ isSidebarCollapsed, onToggleSidebar }) {
  const navigate = useNavigate();
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [, setProfileVersion] = useState(0);
  const profileRef = useRef(null);
  const userEmail = getUserEmail();
  const profileDisplayName = userEmail.includes("@") ? userEmail.split("@")[0] : userEmail;
  const roleLabel = getPrimaryRoleLabel();

  const refreshProfile = () => {
    setProfileVersion((current) => current + 1);
  };

  const openProfileSettings = () => {
    setIsProfileOpen(false);
    navigate("/parametres-profil");
  };

  useEffect(() => {
    const closeProfileMenu = (event) => {
      if (profileRef.current && !profileRef.current.contains(event.target)) {
        setIsProfileOpen(false);
      }
    };

    document.addEventListener("mousedown", closeProfileMenu);
    window.addEventListener("profile-updated", refreshProfile);

    return () => {
      document.removeEventListener("mousedown", closeProfileMenu);
      window.removeEventListener("profile-updated", refreshProfile);
    };
  }, []);

  return (
    <header className="navbar">
      <button
        className="icon-button"
        type="button"
        onClick={onToggleSidebar}
        aria-label={isSidebarCollapsed ? "Afficher le menu" : "Réduire le menu"}
      >
        <Menu size={24} />
      </button>

      <div className="navbar-search">
        <Search size={20} />
        <input
          type="text"
          placeholder="Rechercher (formations, participants, formateurs...)"
        />
      </div>

      <div className="navbar-actions">
        <button className="notification-button" type="button">
          <Bell size={22} />
          <span>3</span>
        </button>

        <div className="profile-menu-wrapper" ref={profileRef}>
          <button
            type="button"
            className="user-profile"
            onClick={() => setIsProfileOpen(!isProfileOpen)}
            aria-expanded={isProfileOpen}
            aria-haspopup="menu"
          >
            <div className="avatar">
              <UserRound size={23} />
            </div>
            <div className="profile-text">
              <strong>{profileDisplayName}</strong>
              <p>{roleLabel}</p>
            </div>
            <ChevronDown
              size={18}
              className={isProfileOpen ? "profile-chevron open" : "profile-chevron"}
            />
          </button>

          {isProfileOpen && (
            <div className="profile-dropdown" role="menu">
              <div className="profile-dropdown-header">
                <strong>{userEmail}</strong>
                <span>{roleLabel}</span>
              </div>

              <button type="button" role="menuitem" onClick={openProfileSettings}>
                <Settings size={18} />
                <span>Paramètres du profil</span>
              </button>

              <button type="button" role="menuitem" onClick={logout}>
                <LogOut size={18} />
                <span>Déconnexion</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

export default Navbar;
