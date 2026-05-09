import { useEffect, useMemo, useState } from "react";
import { BriefcaseBusiness, Edit3, Plus, Search, Trash2, UserRoundCheck, X } from "lucide-react";
import Pagination, { usePagination } from "../components/Pagination";
import {
  createFormateur,
  deleteFormateur,
  getEmployeurs,
  getFormateurs,
  updateFormateur,
} from "../services/trainingService";

const initialForm = {
  nom: "",
  prenom: "",
  email: "",
  tel: "",
  type: "interne",
  employeurId: "",
};

function Formateurs() {
  const [formateurs, setFormateurs] = useState([]);
  const [employeurs, setEmployeurs] = useState([]);
  const [formData, setFormData] = useState(initialForm);
  const [editingId, setEditingId] = useState(null);
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [showErrorModal, setShowErrorModal] = useState(false);
  const [modalErrorMessage, setModalErrorMessage] = useState("");

  const loadData = async () => {
    setLoading(true);
    setError("");

    try {
      const [formateursData, employeursData] = await Promise.all([
        getFormateurs(),
        getEmployeurs(),
      ]);

      setFormateurs(formateursData);
      setEmployeurs(employeursData);
    } catch {
      setError("Impossible de charger les formateurs depuis le backend.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const filteredFormateurs = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();

    return formateurs.filter((formateur) => {
      const fullName = `${formateur.nom || ""} ${formateur.prenom || ""}`.toLowerCase();
      const email = (formateur.email || "").toLowerCase();
      const type = (formateur.type || "").toLowerCase();

      const matchesSearch =
        !normalizedSearch ||
        fullName.includes(normalizedSearch) ||
        email.includes(normalizedSearch) ||
        (formateur.tel || "").includes(normalizedSearch);

      const matchesType = !typeFilter || type === typeFilter;

      return matchesSearch && matchesType;
    });
  }, [formateurs, search, typeFilter]);

  const stats = {
    total: formateurs.length,
    internes: formateurs.filter((formateur) => formateur.type?.toLowerCase() === "interne").length,
    externes: formateurs.filter((formateur) => formateur.type?.toLowerCase() === "externe").length,
    employeurs: employeurs.length,
  };

  const {
    page,
    pageSize,
    totalPages,
    paginatedItems: paginatedFormateurs,
    setPage,
    setPageSize,
    resetPage,
  } = usePagination(filteredFormateurs, 10);

  useEffect(() => {
    resetPage();
  }, [search, typeFilter]);

  const handleChange = (event) => {
    const { name, value } = event.target;

    setFormData((current) => ({
      ...current,
      [name]: value,
      ...(name === "type" && value === "interne" ? { employeurId: "" } : {}),
    }));
  };

  const resetForm = () => {
    setFormData(initialForm);
    setEditingId(null);
    setError("");
    setIsFormOpen(false);
  };

  const handleEdit = (formateur) => {
    setEditingId(formateur.id);
    setFormData({
      nom: formateur.nom || "",
      prenom: formateur.prenom || "",
      email: formateur.email || "",
      tel: formateur.tel || "",
      type: formateur.type || "interne",
      employeurId: formateur.employeur?.id?.toString() || "",
    });
    setIsFormOpen(true);
  };

  const buildPayload = () => ({
    nom: formData.nom.trim(),
    prenom: formData.prenom.trim(),
    email: formData.email.trim(),
    tel: formData.tel.trim(),
    type: formData.type,
    employeur:
      formData.type === "externe" && formData.employeurId
        ? { id: Number(formData.employeurId) }
        : null,
  });

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");

    if (!formData.nom || !formData.prenom || !formData.type) {
      setError("Veuillez renseigner le nom, le prénom et le type du formateur.");
      return;
    }

    if (formData.type === "externe" && !formData.employeurId) {
      setError("Veuillez selectionner un employeur pour le formateur externe.");
      return;
    }

    setSaving(true);

    try {
      if (editingId) {
        await updateFormateur(editingId, buildPayload());
      } else {
        await createFormateur(buildPayload());
      }

      resetForm();
      await loadData();
    } catch {
      setError("Enregistrement impossible. Vérifiez les informations saisies.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (formateur) => {
    const confirmed = window.confirm(`Supprimer le formateur ${formateur.prenom} ${formateur.nom} ?`);

    if (!confirmed) {
      return;
    }

    try {
      await deleteFormateur(formateur.id);
      await loadData();
    } catch {
      setModalErrorMessage("Suppression impossible. Ce formateur est lié à une ou plusieurs formations.");
      setShowErrorModal(true);
    }
  };

  return (
    <div className="crud-page">
      <div className="page-heading">
        <h1>Formateurs</h1>
        <p>Gérez les formateurs internes et externes utilisés dans vos sessions.</p>
      </div>

      <section className="crud-stats-grid">
        <article className="mini-stat-card">
          <UserRoundCheck size={28} />
          <span>Formateurs actifs</span>
          <strong>{stats.total}</strong>
        </article>
        <article className="mini-stat-card">
          <UserRoundCheck size={28} />
          <span>Internes</span>
          <strong>{stats.internes}</strong>
        </article>
        <article className="mini-stat-card">
          <BriefcaseBusiness size={28} />
          <span>Externes</span>
          <strong>{stats.externes}</strong>
        </article>
        <article className="mini-stat-card">
          <BriefcaseBusiness size={28} />
          <span>Employeurs</span>
          <strong>{stats.employeurs}</strong>
        </article>
      </section>

      <section className="crud-layout crud-full-layout">
        <div className="crud-main">
          <div className="crud-toolbar panel">
            <div className="filter-field">
              <label>Type</label>
              <select value={typeFilter} onChange={(event) => setTypeFilter(event.target.value)}>
                <option value="">Tous les types</option>
                <option value="interne">Interne</option>
                <option value="externe">Externe</option>
              </select>
            </div>

            <div className="search-field wide">
              <Search size={19} />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Rechercher un formateur..."
              />
            </div>

            <button
              className="primary-button toolbar-primary-button"
              type="button"
              onClick={() => {
                setFormData(initialForm);
                setEditingId(null);
                setError("");
                setIsFormOpen(true);
              }}
            >
              <Plus size={17} />
              Ajouter
            </button>
          </div>

          <div className="crud-table-card panel">
            {loading ? (
              <p className="state-message">Chargement des formateurs...</p>
            ) : (
              <div className="crud-table-wrap">
                <table className="crud-table">
                  <thead>
                    <tr>
                      <th>Nom</th>
                      <th>Prénom</th>
                      <th>Email</th>
                      <th>Téléphone</th>
                      <th>Type</th>
                      <th>Employeur</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {paginatedFormateurs.map((formateur) => (
                      <tr key={formateur.id}>
                        <td>{formateur.nom}</td>
                        <td>{formateur.prenom}</td>
                        <td>{formateur.email || "-"}</td>
                        <td>{formateur.tel || "-"}</td>
                        <td>
                          <span className={formateur.type?.toLowerCase() === "externe" ? "badge warning" : "badge success"}>
                            {formateur.type || "-"}
                          </span>
                        </td>
                        <td>{formateur.employeur?.nomEmployeur || "-"}</td>
                        <td>
                          <div className="table-actions">
                            <button type="button" onClick={() => handleEdit(formateur)}>
                              <Edit3 size={16} />
                            </button>
                            <button type="button" onClick={() => handleDelete(formateur)}>
                              <Trash2 size={16} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                {filteredFormateurs.length === 0 && (
                  <p className="state-message">Aucun formateur trouvé.</p>
                )}
              </div>
            )}

            <div className="table-footer">
              Affichage de {filteredFormateurs.length} formateur(s) sur {formateurs.length}
            </div>
            <Pagination
              page={page}
              pageSize={pageSize}
              totalPages={totalPages}
              totalItems={filteredFormateurs.length}
              onPageChange={setPage}
              onPageSizeChange={setPageSize}
            />
          </div>
        </div>

        {isFormOpen && (
          <div className="modal-backdrop" role="dialog" aria-modal="true">
            <div className="modal-panel form-modal">
              <div className="modal-header">
                <div>
                  <h2>{editingId ? "Modifier un formateur" : "Ajouter un formateur"}</h2>
                </div>
                <button className="modal-close" type="button" onClick={resetForm}>
                  <X size={18} />
                </button>
              </div>
        <aside className="crud-side-panel panel">
          <div className="form-title-row">
            <div>
              <h2>{editingId ? "Modifier un formateur" : "Ajouter un formateur"}</h2>
              <p>Les formateurs externes peuvent être liés à un employeur.</p>
            </div>
            <div className="form-title-icon">
              <Plus size={20} />
            </div>
          </div>

          {error && <div className="form-error">{error}</div>}

          <form className="crud-form" onSubmit={handleSubmit}>
            <div className="form-grid two-columns">
              <label>
                Nom
                <input name="nom" value={formData.nom} onChange={handleChange} placeholder="Ex : Benali" />
              </label>
              <label>
                Prénom
                <input name="prenom" value={formData.prenom} onChange={handleChange} placeholder="Ex : Ahmed" />
              </label>
            </div>

            <label>
              Email
              <input name="email" type="email" value={formData.email} onChange={handleChange} placeholder="formateur@domaine.com" />
            </label>

            <label>
              Téléphone
              <input name="tel" value={formData.tel} onChange={handleChange} placeholder="06 12 34 56 78" />
            </label>

            <label>
              Type
              <select name="type" value={formData.type} onChange={handleChange}>
                <option value="interne">Interne</option>
                <option value="externe">Externe</option>
              </select>
            </label>

            {formData.type === "externe" && (
              <label>
                Employeur
                <select name="employeurId" value={formData.employeurId} onChange={handleChange}>
                  <option value="">Selectionner un employeur</option>
                  {employeurs.map((employeur) => (
                    <option key={employeur.id} value={employeur.id}>
                      {employeur.nomEmployeur}
                    </option>
                  ))}
                </select>
              </label>
            )}

            <div className="form-actions">
              {editingId && (
                <button className="secondary-button" type="button" onClick={resetForm}>
                  Annuler
                </button>
              )}
              <button className="primary-button" type="submit" disabled={saving}>
                {saving ? "Enregistrement..." : editingId ? "Mettre à jour" : "Ajouter"}
              </button>
            </div>
          </form>
        </aside>
            </div>
          </div>
        )}
      </section>

      {showErrorModal && (
        <div className="modal-backdrop" onClick={() => setShowErrorModal(false)}>
          <div className="modal-panel" style={{ maxWidth: '450px' }} onClick={e => e.stopPropagation()}>
            <div className="modal-header" style={{ borderBottom: 'none', paddingBottom: '10px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <div style={{ background: '#fee2e2', color: '#dc2626', padding: '8px', borderRadius: '50%' }}>
                  <X size={20} />
                </div>
                <h2 style={{ margin: 0, color: '#111827', fontSize: '18px' }}>Action impossible</h2>
              </div>
              <button className="modal-close" onClick={() => setShowErrorModal(false)}>
                <X size={18} />
              </button>
            </div>
            <div style={{ padding: '0 24px 24px' }}>
              <p style={{ color: '#4b5563', fontSize: '14px', lineHeight: '1.5', margin: '0 0 20px' }}>
                {modalErrorMessage}
              </p>
              <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                <button 
                  className="primary-button" 
                  onClick={() => setShowErrorModal(false)}
                  style={{ minHeight: '40px' }}
                >
                  D'accord
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default Formateurs;
