import { useEffect, useMemo, useState } from "react";
import { Edit3, Filter, Plus, Search, Trash2, Users, X } from "lucide-react";
import Pagination, { usePagination } from "../components/Pagination";
import {
  createParticipant,
  deleteParticipant,
  getParticipants,
  getParticipantProfils,
  getParticipantStructures,
  updateParticipant,
} from "../services/trainingService";

const initialForm = {
  nom: "",
  prenom: "",
  email: "",
  tel: "",
  structureId: "",
  profilId: "",
};

function Participants() {
  const [participants, setParticipants] = useState([]);
  const [structures, setStructures] = useState([]);
  const [profils, setProfils] = useState([]);
  const [formData, setFormData] = useState(initialForm);
  const [editingId, setEditingId] = useState(null);
  const [search, setSearch] = useState("");
  const [structureFilter, setStructureFilter] = useState("");
  const [profilFilter, setProfilFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [showErrorModal, setShowErrorModal] = useState(false);
  const [modalErrorMessage, setModalErrorMessage] = useState("");

  const loadData = async () => {
    setError("");
    setLoading(true);

    try {
      const [participantsData, structuresData, profilsData] = await Promise.all([
        getParticipants(),
        getParticipantStructures(),
        getParticipantProfils(),
      ]);

      setParticipants(participantsData);
      setStructures(structuresData);
      setProfils(profilsData);
    } catch (err) {
      setError("Impossible de charger les participants depuis le backend.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const filteredParticipants = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();

    return participants.filter((participant) => {
      const fullName = `${participant.nom || ""} ${participant.prenom || ""}`.toLowerCase();
      const email = (participant.email || "").toLowerCase();
      const structureId = participant.structure?.id?.toString() || "";
      const profilId = participant.profil?.id?.toString() || "";

      const matchesSearch =
        !normalizedSearch ||
        fullName.includes(normalizedSearch) ||
        email.includes(normalizedSearch) ||
        (participant.tel || "").includes(normalizedSearch);

      const matchesStructure = !structureFilter || structureId === structureFilter;
      const matchesProfil = !profilFilter || profilId === profilFilter;

      return matchesSearch && matchesStructure && matchesProfil;
    });
  }, [participants, search, structureFilter, profilFilter]);

  const stats = {
    total: participants.length,
    profils: new Set(participants.map((participant) => participant.profil?.id).filter(Boolean)).size,
    structures: new Set(participants.map((participant) => participant.structure?.id).filter(Boolean)).size,
    emails: participants.filter((participant) => participant.email).length,
  };

  const {
    page,
    pageSize,
    totalPages,
    paginatedItems: paginatedParticipants,
    setPage,
    setPageSize,
    resetPage,
  } = usePagination(filteredParticipants, 10);

  useEffect(() => {
    resetPage();
  }, [search, structureFilter, profilFilter]);

  const handleChange = (event) => {
    const { name, value } = event.target;
    setFormData((current) => ({ ...current, [name]: value }));
  };

  const resetForm = () => {
    setFormData(initialForm);
    setEditingId(null);
    setError("");
    setIsFormOpen(false);
  };

  const handleEdit = (participant) => {
    setEditingId(participant.id);
    setFormData({
      nom: participant.nom || "",
      prenom: participant.prenom || "",
      email: participant.email || "",
      tel: participant.tel || "",
      structureId: participant.structure?.id?.toString() || "",
      profilId: participant.profil?.id?.toString() || "",
    });
    setIsFormOpen(true);
  };

  const buildPayload = () => ({
    nom: formData.nom.trim(),
    prenom: formData.prenom.trim(),
    email: formData.email.trim(),
    tel: formData.tel.trim(),
    structure: { id: Number(formData.structureId) },
    profil: { id: Number(formData.profilId) },
  });

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");

    if (!formData.nom || !formData.prenom || !formData.structureId || !formData.profilId) {
      setError("Veuillez renseigner le nom, le prénom, la structure et le profil.");
      return;
    }

    setSaving(true);

    try {
      if (editingId) {
        await updateParticipant(editingId, buildPayload());
      } else {
        await createParticipant(buildPayload());
      }

      resetForm();
      await loadData();
    } catch (err) {
      setError(err.response?.data?.message || "Enregistrement impossible. Vérifiez les champs saisis.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (participant) => {
    const confirmed = window.confirm(
      `Supprimer le participant ${participant.prenom} ${participant.nom} ?`
    );

    if (!confirmed) {
      return;
    }

    try {
      await deleteParticipant(participant.id);
      await loadData();
    } catch (err) {
      setModalErrorMessage("Suppression impossible. Ce participant est lié à une ou plusieurs formations.");
      setShowErrorModal(true);
    }
  };

  return (
    <div className="crud-page participants-crud">
      <div className="page-heading">
        <h1>Gestion des participants</h1>
        <p>Consultez, ajoutez et mettez à jour les participants inscrits aux formations.</p>
      </div>

      <section className="crud-stats-grid">
        <article className="mini-stat-card">
          <Users size={28} />
          <span>Participants totaux</span>
          <strong>{stats.total}</strong>
        </article>
        <article className="mini-stat-card">
          <Users size={28} />
          <span>Profils</span>
          <strong>{stats.profils}</strong>
        </article>
        <article className="mini-stat-card">
          <Users size={28} />
          <span>Structures</span>
          <strong>{stats.structures}</strong>
        </article>
        <article className="mini-stat-card">
          <Users size={28} />
          <span>Emails validés</span>
          <strong>{stats.emails}</strong>
        </article>
      </section>

      <section className="crud-layout crud-full-layout">
        <div className="crud-main">
          <div className="crud-toolbar panel">
            <div className="filter-field">
              <label>Structure</label>
              <select value={structureFilter} onChange={(event) => setStructureFilter(event.target.value)}>
                <option value="">Toutes les structures</option>
                {structures.map((structure) => (
                  <option key={structure.id} value={structure.id}>
                    {structure.libelle}
                  </option>
                ))}
              </select>
            </div>

            <div className="filter-field">
              <label>Profil</label>
              <select value={profilFilter} onChange={(event) => setProfilFilter(event.target.value)}>
                <option value="">Tous les profils</option>
                {profils.map((profil) => (
                  <option key={profil.id} value={profil.id}>
                    {profil.libelle}
                  </option>
                ))}
              </select>
            </div>

            <div className="search-field">
              <Search size={19} />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Rechercher un participant..."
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
              <p className="state-message">Chargement des participants...</p>
            ) : (
              <div className="crud-table-wrap">
                <table className="crud-table">
                  <thead>
                    <tr>
                      <th>Nom</th>
                      <th>Prénom</th>
                      <th>Email</th>
                      <th>Téléphone</th>
                      <th>Structure</th>
                      <th>Profil</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {paginatedParticipants.map((participant) => (
                      <tr key={participant.id}>
                        <td>{participant.nom}</td>
                        <td>{participant.prenom}</td>
                        <td>{participant.email || "-"}</td>
                        <td>{participant.tel || "-"}</td>
                        <td>{participant.structure?.libelle || "-"}</td>
                        <td>{participant.profil?.libelle || "-"}</td>
                        <td>
                          <div className="table-actions">
                            <button type="button" onClick={() => handleEdit(participant)}>
                              <Edit3 size={16} />
                            </button>
                            <button type="button" onClick={() => handleDelete(participant)}>
                              <Trash2 size={16} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                {filteredParticipants.length === 0 && (
                  <p className="state-message">Aucun participant trouvé.</p>
                )}
              </div>
            )}

            <div className="table-footer">
              Affichage de {filteredParticipants.length} participant(s) sur {participants.length}
            </div>
            <Pagination
              page={page}
              pageSize={pageSize}
              totalPages={totalPages}
              totalItems={filteredParticipants.length}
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
                  <h2>{editingId ? "Modifier un participant" : "Ajouter un participant"}</h2>
                </div>
                <button className="modal-close" type="button" onClick={resetForm}>
                  <X size={18} />
                </button>
              </div>
        <aside className="crud-side-panel panel">
          <div className="form-title-row">
            <div>
              <h2>{editingId ? "Modifier un participant" : "Ajouter un participant"}</h2>
              <p>Les champs avec sélection sont liés à la base.</p>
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
                <input name="nom" value={formData.nom} onChange={handleChange} placeholder="Ex : KHALDI" />
              </label>
              <label>
                Prénom
                <input name="prenom" value={formData.prenom} onChange={handleChange} placeholder="Ex : Youssef" />
              </label>
            </div>

            <label>
              Email
              <input name="email" type="email" value={formData.email} onChange={handleChange} placeholder="nom@domaine.com" />
            </label>

            <label>
              Téléphone
              <input name="tel" value={formData.tel} onChange={handleChange} placeholder="06 12 34 56 78" />
            </label>

            <label>
              Structure
              <select name="structureId" value={formData.structureId} onChange={handleChange}>
                <option value="">Sélectionner une structure</option>
                {structures.map((structure) => (
                  <option key={structure.id} value={structure.id}>
                    {structure.libelle}
                  </option>
                ))}
              </select>
            </label>

            <label>
              Profil
              <select name="profilId" value={formData.profilId} onChange={handleChange}>
                <option value="">Sélectionner un profil</option>
                {profils.map((profil) => (
                  <option key={profil.id} value={profil.id}>
                    {profil.libelle}
                  </option>
                ))}
              </select>
            </label>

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

export default Participants;
