import { useEffect, useMemo, useState } from "react";
import { Edit3, Plus, Search, ShieldCheck, Trash2, UserRoundCog, Users } from "lucide-react";
import {
  createUser,
  deleteUser,
  getUsers,
  updateUser,
} from "../services/trainingService";

const roles = [
  { value: "ROLE_ADMIN", label: "Administrateur" },
  { value: "ROLE_RESPONSABLE", label: "Responsable" },
  { value: "ROLE_USER", label: "Utilisateur" },
];

const initialForm = {
  email: "",
  password: "",
  role: "ROLE_USER",
};

function getUserRole(user) {
  return user.roles?.[0]?.name || "ROLE_USER";
}

function getRoleLabel(roleValue) {
  return roles.find((role) => role.value === roleValue)?.label || roleValue;
}

function getRoleBadgeClass(roleValue) {
  if (roleValue === "ROLE_ADMIN") {
    return "badge warning";
  }

  if (roleValue === "ROLE_RESPONSABLE") {
    return "badge info";
  }

  return "badge success";
}

function Utilisateurs() {
  const [users, setUsers] = useState([]);
  const [formData, setFormData] = useState(initialForm);
  const [editingId, setEditingId] = useState(null);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const loadData = async () => {
    setLoading(true);
    setError("");

    try {
      const data = await getUsers();
      setUsers(data);
    } catch {
      setError("Impossible de charger les comptes utilisateurs depuis le backend.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const filteredUsers = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();

    return users.filter((user) => {
      const role = getUserRole(user);
      const matchesSearch = !normalizedSearch || (user.email || "").toLowerCase().includes(normalizedSearch);
      const matchesRole = !roleFilter || role === roleFilter;

      return matchesSearch && matchesRole;
    });
  }, [users, search, roleFilter]);

  const stats = {
    total: users.length,
    admins: users.filter((user) => getUserRole(user) === "ROLE_ADMIN").length,
    responsables: users.filter((user) => getUserRole(user) === "ROLE_RESPONSABLE").length,
    simples: users.filter((user) => getUserRole(user) === "ROLE_USER").length,
  };

  const handleChange = (event) => {
    const { name, value } = event.target;
    setFormData((current) => ({ ...current, [name]: value }));
  };

  const resetForm = () => {
    setFormData(initialForm);
    setEditingId(null);
    setError("");
  };

  const handleEdit = (user) => {
    setEditingId(user.id);
    setFormData({
      email: user.email || "",
      password: "",
      role: getUserRole(user),
    });
  };

  const buildPayload = () => ({
    email: formData.email.trim(),
    password: formData.password,
    role: formData.role,
  });

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");

    if (!formData.email.trim()) {
      setError("Veuillez renseigner l'email.");
      return;
    }

    if (!editingId && !formData.password.trim()) {
      setError("Veuillez renseigner un mot de passe pour le nouveau compte.");
      return;
    }

    setSaving(true);

    try {
      await (editingId
        ? updateUser(editingId, buildPayload())
        : createUser(buildPayload()));

      resetForm();
      await loadData();
    } catch {
      setError("Enregistrement impossible. Vérifiez l'email et le rôle choisi.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (user) => {
    const confirmed = window.confirm(`Supprimer le compte ${user.email} ?`);

    if (!confirmed) {
      return;
    }

    try {
      await deleteUser(user.id);
      await loadData();
    } catch {
      setError("Suppression impossible pour ce compte.");
    }
  };

  return (
    <div className="crud-page">
      <div className="page-heading">
        <h1>Utilisateurs</h1>
        <p>Gérez les comptes et les rôles : administrateur, responsable et utilisateur.</p>
      </div>

      <section className="crud-stats-grid">
        <article className="mini-stat-card">
          <Users size={28} />
          <span>Comptes</span>
          <strong>{stats.total}</strong>
        </article>
        <article className="mini-stat-card">
          <ShieldCheck size={28} />
          <span>Admins</span>
          <strong>{stats.admins}</strong>
        </article>
        <article className="mini-stat-card">
          <UserRoundCog size={28} />
          <span>Responsables</span>
          <strong>{stats.responsables}</strong>
        </article>
        <article className="mini-stat-card">
          <Users size={28} />
          <span>Utilisateurs</span>
          <strong>{stats.simples}</strong>
        </article>
      </section>

      <section className="crud-layout admin-users-layout">
        <div className="crud-main">
          <div className="crud-toolbar panel">
            <div className="filter-field">
              <label>Rôle</label>
              <select value={roleFilter} onChange={(event) => setRoleFilter(event.target.value)}>
                <option value="">Tous les rôles</option>
                {roles.map((role) => (
                  <option key={role.value} value={role.value}>
                    {role.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="search-field wide">
              <Search size={19} />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Rechercher un email..."
              />
            </div>
          </div>

          <div className="crud-table-card panel">
            {loading ? (
              <p className="state-message">Chargement des utilisateurs...</p>
            ) : (
              <div className="crud-table-wrap">
                <table className="crud-table">
                  <thead>
                    <tr>
                      <th>ID</th>
                      <th>Email</th>
                      <th>Rôle</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredUsers.map((user) => {
                      const role = getUserRole(user);

                      return (
                        <tr key={user.id}>
                          <td>{user.id}</td>
                          <td>{user.email}</td>
                          <td>
                            <span className={getRoleBadgeClass(role)}>
                              {getRoleLabel(role)}
                            </span>
                          </td>
                          <td>
                            <div className="table-actions">
                              <button type="button" onClick={() => handleEdit(user)}>
                                <Edit3 size={16} />
                              </button>
                              <button type="button" onClick={() => handleDelete(user)}>
                                <Trash2 size={16} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>

                {filteredUsers.length === 0 && (
                  <p className="state-message">Aucun utilisateur trouvé.</p>
                )}
              </div>
            )}

            <div className="table-footer">
              Affichage de {filteredUsers.length} compte(s) sur {users.length}
            </div>
          </div>
        </div>

        <aside className="crud-side-panel panel">
          <div className="form-title-row">
            <div>
              <h2>{editingId ? "Modifier un compte" : "Créer un compte"}</h2>
              <p>Le rôle choisi contrôle les pages et les API accessibles.</p>
            </div>
            <div className="form-title-icon">
              <Plus size={20} />
            </div>
          </div>

          {error && <div className="form-error">{error}</div>}

          <form className="crud-form" onSubmit={handleSubmit}>
            <label>
              Email
              <input
                name="email"
                type="email"
                value={formData.email}
                onChange={handleChange}
                placeholder="compte@formation.com"
              />
            </label>

            <label>
              Mot de passe
              <input
                name="password"
                type="password"
                value={formData.password}
                onChange={handleChange}
                placeholder={editingId ? "Laisser vide pour ne pas changer" : "Mot de passe"}
              />
            </label>

            <label>
              Rôle
              <select name="role" value={formData.role} onChange={handleChange}>
                {roles.map((role) => (
                  <option key={role.value} value={role.value}>
                    {role.label}
                  </option>
                ))}
              </select>
            </label>

            <div className="admin-role-help">
              <strong>Règles d'accès</strong>
              <p>Admin : accès total.</p>
              <p>Responsable : formations, formateurs, participants et statistiques.</p>
              <p>Utilisateur : formations, formateurs et participants.</p>
            </div>

            <div className="form-actions">
              {editingId && (
                <button className="secondary-button" type="button" onClick={resetForm}>
                  Annuler
                </button>
              )}
              <button className="primary-button" type="submit" disabled={saving}>
                {saving ? "Enregistrement..." : editingId ? "Mettre à jour" : "Créer"}
              </button>
            </div>
          </form>
        </aside>
      </section>
    </div>
  );
}

export default Utilisateurs;
