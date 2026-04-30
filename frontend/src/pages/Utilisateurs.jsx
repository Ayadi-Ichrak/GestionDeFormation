import { useEffect, useMemo, useState } from "react";
import { Edit3, Plus, Search, ShieldCheck, Trash2, UserRoundCog, Users } from "lucide-react";
import Pagination, { usePagination } from "../components/Pagination";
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

function getRequestError(error, fallbackMessage) {
  const backendMessage = error.response?.data?.message || error.response?.data;

  if (typeof backendMessage === "string" && backendMessage.trim()) {
    return backendMessage;
  }

  if (error.response?.status === 403) {
    return "Action refusee. Verifiez que vous etes connecte avec un compte administrateur.";
  }

  if (!error.response) {
    return "Connexion impossible au backend. Verifiez que Spring Boot est lance sur le port 8081.";
  }

  return `${fallbackMessage} Code erreur : ${error.response.status}.`;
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
  const [success, setSuccess] = useState("");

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

  const {
    page,
    pageSize,
    totalPages,
    paginatedItems: paginatedUsers,
    setPage,
    setPageSize,
    resetPage,
  } = usePagination(filteredUsers, 10);

  useEffect(() => {
    resetPage();
  }, [search, roleFilter]);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setFormData((current) => ({ ...current, [name]: value }));
  };

  const resetForm = () => {
    setFormData(initialForm);
    setEditingId(null);
    setError("");
    setSuccess("");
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
    setSuccess("");

    if (!formData.email.trim()) {
      setError("Veuillez renseigner l'email.");
      return;
    }

    setSaving(true);

    try {
      const response = await (editingId
        ? updateUser(editingId, buildPayload())
        : createUser(buildPayload()));

      resetForm();
      await loadData();

      if (!editingId && response?.mailStatus) {
        if (response.mailSent) {
          setSuccess(`Compte cree. ${response.mailStatus}`);
        } else if (response.generatedPassword) {
          setSuccess(
            `Compte cree, mais l'email n'a pas ete envoye. Mot de passe genere : ${response.generatedPassword}. Detail SMTP : ${response.mailStatus}`
          );
        } else {
          setSuccess(`Compte cree. Detail SMTP : ${response.mailStatus}`);
        }
      }
    } catch (err) {
      setError(
        getRequestError(
          err,
          "Enregistrement impossible. Verifiez l'email et le role choisi."
        )
      );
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
        <p>Gerez les comptes et les roles : administrateur, responsable et utilisateur.</p>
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
              <label>Role</label>
              <select value={roleFilter} onChange={(event) => setRoleFilter(event.target.value)}>
                <option value="">Tous les roles</option>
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
                      <th>Role</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {paginatedUsers.map((user) => {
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
                  <p className="state-message">Aucun utilisateur trouve.</p>
                )}
              </div>
            )}

            <div className="table-footer">
              Affichage de {filteredUsers.length} compte(s) sur {users.length}
            </div>
            <Pagination
              page={page}
              pageSize={pageSize}
              totalPages={totalPages}
              totalItems={filteredUsers.length}
              onPageChange={setPage}
              onPageSizeChange={setPageSize}
            />
          </div>
        </div>

        <aside className="crud-side-panel panel">
          <div className="form-title-row">
            <div>
              <h2>{editingId ? "Modifier un compte" : "Creer un compte"}</h2>
              <p>Le role choisi controle les pages et les API accessibles.</p>
            </div>
            <div className="form-title-icon">
              <Plus size={20} />
            </div>
          </div>

          {error && <div className="form-error">{error}</div>}
          {success && <div className="form-success">{success}</div>}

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
                placeholder={editingId ? "Laisser vide pour ne pas changer" : "Laisser vide pour generer automatiquement"}
              />
              {!editingId && (
                <small className="field-hint">Si ce champ reste vide, un mot de passe sera genere et envoye par email.</small>
              )}
            </label>

            <label>
              Role
              <select name="role" value={formData.role} onChange={handleChange}>
                {roles.map((role) => (
                  <option key={role.value} value={role.value}>
                    {role.label}
                  </option>
                ))}
              </select>
            </label>

            <div className="admin-role-help">
              <strong>Regles d'acces</strong>
              <p>Admin : acces total.</p>
              <p>Responsable : tableau de bord uniquement.</p>
              <p>Utilisateur : formations, formateurs et participants.</p>
            </div>

            <div className="form-actions">
              {editingId && (
                <button className="secondary-button" type="button" onClick={resetForm}>
                  Annuler
                </button>
              )}
              <button className="primary-button" type="submit" disabled={saving}>
                {saving ? "Enregistrement..." : editingId ? "Mettre a jour" : "Creer"}
              </button>
            </div>
          </form>
        </aside>
      </section>
    </div>
  );
}

export default Utilisateurs;
