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
import {
  getDashboardData,
  getFormateurs,
  getFormations,
  getParticipants,
} from "../services/trainingService";
import { getPrimaryRole, getPrimaryRoleLabel, getUserEmail, logout } from "../utils/tokenUtils";

function Navbar({ isSidebarCollapsed, onToggleSidebar }) {
  const navigate = useNavigate();
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [searchValue, setSearchValue] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [, setProfileVersion] = useState(0);
  const profileRef = useRef(null);
  const searchRef = useRef(null);
  const userEmail = getUserEmail();
  const profileDisplayName = userEmail.includes("@") ? userEmail.split("@")[0] : userEmail;
  const roleLabel = getPrimaryRoleLabel();
  const primaryRole = getPrimaryRole();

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

      if (searchRef.current && !searchRef.current.contains(event.target)) {
        setIsSearchOpen(false);
      }
    };

    document.addEventListener("mousedown", closeProfileMenu);
    window.addEventListener("profile-updated", refreshProfile);

    return () => {
      document.removeEventListener("mousedown", closeProfileMenu);
      window.removeEventListener("profile-updated", refreshProfile);
    };
  }, []);

  useEffect(() => {
    const query = searchValue.trim().toLowerCase();

    if (query.length < 2) {
      setSearchResults([]);
      return;
    }

    const loadSearchResults = async () => {
      try {
        let formations = [];
        let participants = [];
        let formateurs = [];

        if (getPrimaryRole() === "ROLE_RESPONSABLE") {
          const data = await getDashboardData();
          formations = data.formations || [];
          participants = data.participants || [];
          formateurs = data.formateurs || [];
        } else {
          const [formationsResult, participantsResult, formateursResult] = await Promise.allSettled([
            getFormations(),
            getParticipants(),
            getFormateurs(),
          ]);

          formations = formationsResult.status === "fulfilled" ? formationsResult.value || [] : [];
          participants = participantsResult.status === "fulfilled" ? participantsResult.value || [] : [];
          formateurs = formateursResult.status === "fulfilled" ? formateursResult.value || [] : [];
        }

        const results = [
          ...formations
            .filter((formation) =>
              `${formation.titre || ""} ${formation.domaine?.libelle || ""}`.toLowerCase().includes(query)
            )
            .slice(0, 4)
            .map((formation) => ({
              type: "Formation",
              title: formation.titre,
              subtitle: formation.domaine?.libelle || `Annee ${formation.annee || "-"}`,
              path: getPrimaryRole() === "ROLE_RESPONSABLE" ? "/dashboard" : "/formations",
            })),
          ...participants
            .filter((participant) =>
              `${participant.nom || ""} ${participant.prenom || ""} ${participant.email || ""}`.toLowerCase().includes(query)
            )
            .slice(0, 4)
            .map((participant) => ({
              type: "Participant",
              title: `${participant.prenom || ""} ${participant.nom || ""}`.trim() || participant.email,
              subtitle: participant.email || participant.structure?.libelle || "",
              path: getPrimaryRole() === "ROLE_RESPONSABLE" ? "/dashboard" : "/participants",
            })),
          ...formateurs
            .filter((formateur) =>
              `${formateur.nom || ""} ${formateur.prenom || ""} ${formateur.email || ""}`.toLowerCase().includes(query)
            )
            .slice(0, 4)
            .map((formateur) => ({
              type: "Formateur",
              title: `${formateur.prenom || ""} ${formateur.nom || ""}`.trim() || formateur.email,
              subtitle: formateur.email || formateur.type || "",
              path: getPrimaryRole() === "ROLE_RESPONSABLE" ? "/dashboard" : "/formateurs",
            })),
        ].slice(0, 8);

        setSearchResults(results);
        setIsSearchOpen(true);
      } catch {
        setSearchResults([]);
      }
    };

    const timeoutId = window.setTimeout(loadSearchResults, 250);
    return () => window.clearTimeout(timeoutId);
  }, [searchValue]);

  const openSearchResult = (result) => {
    setSearchValue("");
    setIsSearchOpen(false);
    navigate(result.path);
  };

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

      {primaryRole !== "ROLE_RESPONSABLE" && (
        <div className="navbar-search-wrapper" ref={searchRef}>
          <div className="navbar-search">
            <Search size={20} />
            <input
              type="text"
              value={searchValue}
              onChange={(event) => setSearchValue(event.target.value)}
              onFocus={() => setIsSearchOpen(searchResults.length > 0)}
              placeholder="Rechercher (formations, participants, formateurs...)"
            />
          </div>

          {isSearchOpen && searchValue.trim().length >= 2 && (
            <div className="navbar-search-results">
              {searchResults.length === 0 ? (
                <div className="navbar-search-result">
                  <span>Resultat</span>
                  <div>
                    <strong>Aucun resultat</strong>
                    <small>Essayez un autre mot cle.</small>
                  </div>
                </div>
              ) : (
                searchResults.map((result, index) => (
                  <button
                    type="button"
                    className="navbar-search-result"
                    key={`${result.type}-${result.title}-${index}`}
                    onClick={() => openSearchResult(result)}
                  >
                    <span>{result.type}</span>
                    <div>
                      <strong>{result.title}</strong>
                      <small>{result.subtitle}</small>
                    </div>
                  </button>
                ))
              )}
            </div>
          )}
        </div>
      )}

      <div className="navbar-actions">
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
