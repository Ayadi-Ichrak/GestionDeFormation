import { useEffect, useMemo, useRef, useState } from "react";
import { CalendarDays, Download, Edit3, Euro, Plus, Search, Trash2, Users, X } from "lucide-react";
import Pagination, { usePagination } from "../components/Pagination";
import {
  createFormation,
  deleteFormation,
  getDomaines,
  getFormateurs,
  getFormations,
  getParticipants,
  setFormationParticipants,
  updateFormation,
} from "../services/trainingService";

const currentYear = new Date().getFullYear();

const initialForm = {
  titre: "",
  annee: currentYear.toString(),
  duree: "1",
  budget: "",
  dateDebut: "",
  dateFin: "",
  domaineId: "",
  formateurId: "",
  participantIds: [],
};

function formatDateRange(formation) {
  if (!formation.dateDebut && !formation.dateFin) {
    return "-";
  }

  if (formation.dateDebut && formation.dateFin) {
    return `${formation.dateDebut} - ${formation.dateFin}`;
  }

  return formation.dateDebut || formation.dateFin;
}

function addDays(dateValue, days) {
  if (!dateValue || !days || Number(days) < 1) {
    return "";
  }

  const date = new Date(`${dateValue}T00:00:00`);
  date.setDate(date.getDate() + Number(days) - 1);

  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function Formations() {
  const [formations, setFormations] = useState([]);
  const [domaines, setDomaines] = useState([]);
  const [formateurs, setFormateurs] = useState([]);
  const [participants, setParticipants] = useState([]);
  const [formData, setFormData] = useState(initialForm);
  const [editingId, setEditingId] = useState(null);
  const [search, setSearch] = useState("");
  const [participantSearch, setParticipantSearch] = useState("");
  const [domainFilter, setDomainFilter] = useState("");
  const [yearFilter, setYearFilter] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [selectedFormation, setSelectedFormation] = useState(null);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [showErrorModal, setShowErrorModal] = useState(false);
  const [modalErrorMessage, setModalErrorMessage] = useState("");
  const formPanelRef = useRef(null);

  const loadData = async () => {
    setLoading(true);
    setError("");

    try {
      const [formationsData, domainesData, formateursData, participantsData] = await Promise.all([
        getFormations(),
        getDomaines(),
        getFormateurs(),
        getParticipants(),
      ]);

      setFormations(formationsData);
      setDomaines(domainesData);
      setFormateurs(formateursData);
      setParticipants(participantsData);
    } catch {
      setError("Impossible de charger les formations depuis le backend.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const years = useMemo(() => {
    const formationYears = formations.map((formation) => formation.annee).filter(Boolean);
    return [...new Set([currentYear, ...formationYears])].sort((a, b) => b - a);
  }, [formations]);

  const filteredFormations = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();

    return formations.filter((formation) => {
      const title = (formation.titre || "").toLowerCase();
      const domaineId = formation.domaine?.id?.toString() || "";
      const year = formation.annee?.toString() || "";

      const matchesSearch = !normalizedSearch || title.includes(normalizedSearch);
      const matchesDomain = !domainFilter || domaineId === domainFilter;
      const matchesYear = !yearFilter || year === yearFilter;

      return matchesSearch && matchesDomain && matchesYear;
    });
  }, [formations, search, domainFilter, yearFilter]);

  const selectedParticipants = useMemo(
    () =>
      participants.filter((participant) =>
        formData.participantIds.includes(participant.id?.toString())
      ),
    [participants, formData.participantIds]
  );

  const filteredParticipantOptions = useMemo(() => {
    const normalizedSearch = participantSearch.trim().toLowerCase();

    if (!normalizedSearch) {
      return participants;
    }

    return participants.filter((participant) => {
      const fullText = [
        participant.nom,
        participant.prenom,
        participant.email,
        participant.structure?.libelle,
        participant.profil?.libelle,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      return fullText.includes(normalizedSearch);
    });
  }, [participants, participantSearch]);

  const summary = useMemo(() => {
    const participantsLinked = formations.reduce(
      (total, formation) => total + (formation.participants?.length || 0),
      0
    );

    const budget = formations.reduce(
      (total, formation) => total + Number(formation.budget || 0),
      0
    );

    return {
      total: formations.length,
      planned: formations.filter((formation) => formation.dateDebut).length,
      participantsLinked,
      budget,
    };
  }, [formations]);

  const {
    page,
    pageSize,
    totalPages,
    paginatedItems: paginatedFormations,
    setPage,
    setPageSize,
    resetPage,
  } = usePagination(filteredFormations, 10);

  useEffect(() => {
    resetPage();
  }, [search, domainFilter, yearFilter]);

  const handleChange = (event) => {
    const { name, value, selectedOptions } = event.target;

    if (name === "participantIds") {
      setFormData((current) => ({
        ...current,
        participantIds: Array.from(selectedOptions).map((option) => option.value),
      }));
      return;
    }

    setFormData((current) => {
      const next = { ...current, [name]: value };

      if (name === "dateDebut" || name === "duree") {
        next.dateFin = addDays(
          name === "dateDebut" ? value : next.dateDebut,
          name === "duree" ? value : next.duree
        );
      }

      return next;
    });
  };

  const toggleParticipant = (participantId) => {
    const id = participantId?.toString();

    setFormData((current) => ({
      ...current,
      participantIds: current.participantIds.includes(id)
        ? current.participantIds.filter((selectedId) => selectedId !== id)
        : [...current.participantIds, id],
    }));
  };

  const clearParticipants = () => {
    setFormData((current) => ({
      ...current,
      participantIds: [],
    }));
  };

  const resetForm = () => {
    setFormData(initialForm);
    setEditingId(null);
    setError("");
    setParticipantSearch("");
    setIsFormOpen(false);
  };

  const handleAddClick = () => {
    setFormData(initialForm);
    setEditingId(null);
    setError("");
    setParticipantSearch("");
    setIsFormOpen(true);
  };

  const handleEdit = (formation) => {
    setEditingId(formation.id);
    setFormData({
      titre: formation.titre || "",
      annee: formation.annee?.toString() || currentYear.toString(),
      duree: formation.duree?.toString() || "1",
      budget: formation.budget?.toString() || "",
      dateDebut: formation.dateDebut || "",
      dateFin: formation.dateFin || "",
      domaineId: formation.domaine?.id?.toString() || "",
      formateurId: formation.formateur?.id?.toString() || "",
      participantIds: (formation.participants || []).map((participant) => participant.id?.toString()),
    });

    setIsFormOpen(true);
    setParticipantSearch("");
  };

  const buildPayload = () => ({
    titre: formData.titre.trim(),
    annee: Number(formData.annee),
    duree: Number(formData.duree),
    budget: Number(formData.budget || 0),
    dateDebut: formData.dateDebut || null,
    dateFin: formData.dateFin || null,
    domaine: formData.domaineId ? { id: Number(formData.domaineId) } : null,
    formateur: formData.formateurId ? { id: Number(formData.formateurId) } : null,
  });

  const syncParticipants = async (formationId) => {
    const ids = formData.participantIds.map((id) => Number(id));
    await setFormationParticipants(formationId, ids);
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");

    if (!formData.titre || !formData.annee || !formData.duree) {
      setError("Veuillez renseigner le titre, l'année et la durée.");
      return;
    }

    if (formData.dateDebut && formData.dateFin && formData.dateFin < formData.dateDebut) {
      setError("La date de fin doit être supérieure ou égale à la date de début.");
      return;
    }

    setSaving(true);

    try {
      if (editingId) {
        await updateFormation(editingId, buildPayload());
        await syncParticipants(editingId);
      } else {
        const created = await createFormation(buildPayload());
        await syncParticipants(created.id);
      }

      resetForm();
      await loadData();
    } catch {
      setError("Enregistrement impossible. Vérifiez les champs et les relations sélectionnées.");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (formation) => {
    const confirmed = window.confirm(`Supprimer la formation "${formation.titre}" ?`);

    if (!confirmed) {
      return;
    }

    try {
      await deleteFormation(formation.id);
      await loadData();
    } catch {
      setModalErrorMessage("Suppression impossible. Cette formation est liée à d'autres données (participants, planning).");
      setShowErrorModal(true);
    }
  };

  const exportParticipantsToExcel = (formation) => {
    const rows = formation.participants || [];
    const htmlRows = rows.map((participant) => `
      <tr>
        <td>${participant.nom || ""}</td>
        <td>${participant.prenom || ""}</td>
        <td>${participant.email || ""}</td>
        <td>${participant.tel || ""}</td>
        <td>${participant.structure?.libelle || ""}</td>
        <td>${participant.profil?.libelle || ""}</td>
      </tr>
    `).join("");

    const html = `
      <table>
        <thead>
          <tr>
            <th>Nom</th><th>Prenom</th><th>Email</th><th>Telephone</th><th>Structure</th><th>Profil</th>
          </tr>
        </thead>
        <tbody>${htmlRows}</tbody>
      </table>
    `;

    const blob = new Blob([html], { type: "application/vnd.ms-excel;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `participants-${formation.titre || "formation"}.xls`;
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="crud-page">
      <div className="page-heading">
        <h1>Formations</h1>
        <p>Planifiez, organisez et gérez les sessions de formation depuis la base.</p>
      </div>

      <section className="crud-stats-grid dashboard-summary-grid">
        <article className="mini-stat-card">
          <CalendarDays size={28} />
          <span>Formations</span>
          <strong>{loading ? "..." : summary.total}</strong>
        </article>
        <article className="mini-stat-card">
          <CalendarDays size={28} />
          <span>Planifiées</span>
          <strong>{loading ? "..." : summary.planned}</strong>
        </article>
        <article className="mini-stat-card">
          <Users size={28} />
          <span>Participants liés</span>
          <strong>{loading ? "..." : summary.participantsLinked}</strong>
        </article>
        <article className="mini-stat-card">
          <Euro size={28} />
          <span>Budget total</span>
          <strong>{loading ? "..." : `${summary.budget.toLocaleString("fr-FR")} €`}</strong>
        </article>
      </section>

      <section className="crud-layout crud-full-layout formations-layout">
        <div className="crud-main">
          <div className="crud-toolbar panel formations-toolbar">
            <div className="filter-field">
              <label>Année</label>
              <select value={yearFilter} onChange={(event) => setYearFilter(event.target.value)}>
                <option value="">Toutes</option>
                {years.map((year) => (
                  <option key={year} value={year}>
                    {year}
                  </option>
                ))}
              </select>
            </div>

            <div className="filter-field">
              <label>Domaine</label>
              <select value={domainFilter} onChange={(event) => setDomainFilter(event.target.value)}>
                <option value="">Tous</option>
                {domaines.map((domaine) => (
                  <option key={domaine.id} value={domaine.id}>
                    {domaine.libelle}
                  </option>
                ))}
              </select>
            </div>

            <div className="search-field wide">
              <Search size={19} />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Rechercher une formation..."
              />
            </div>

            <button className="primary-button toolbar-primary-button" type="button" onClick={handleAddClick}>
              <Plus size={17} />
              Ajouter
            </button>
          </div>

          <div className="crud-table-card panel">
            {loading ? (
              <p className="state-message">Chargement des formations...</p>
            ) : (
              <div className="crud-table-wrap">
                <table className="crud-table">
                  <thead>
                    <tr>
                      <th>Titre</th>
                      <th>Domaine</th>
                      <th>Dates</th>
                      <th>Formateur</th>
                      <th>Participants</th>
                      <th>Budget</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {paginatedFormations.map((formation) => (
                      <tr key={formation.id}>
                        <td>
                          <strong>{formation.titre}</strong>
                          <small>Année {formation.annee || "-"}</small>
                        </td>
                        <td>{formation.domaine?.libelle || "-"}</td>
                        <td>{formatDateRange(formation)}</td>
                        <td>
                          {formation.formateur
                            ? `${formation.formateur.prenom || ""} ${formation.formateur.nom || ""}`.trim()
                            : "-"}
                        </td>
                        <td>
                          <button
                            type="button"
                            className="participant-count-button"
                            onClick={() => setSelectedFormation(formation)}
                          >
                            {formation.participants?.length || 0}
                          </button>
                        </td>
                        <td>{Number(formation.budget || 0).toLocaleString("fr-FR")} €</td>
                        <td>
                          <div className="table-actions">
                            <button type="button" onClick={() => handleEdit(formation)}>
                              <Edit3 size={16} />
                            </button>
                            <button type="button" onClick={() => handleDelete(formation)}>
                              <Trash2 size={16} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                {filteredFormations.length === 0 && (
                  <p className="state-message">Aucune formation trouvée.</p>
                )}
              </div>
            )}

            <div className="table-footer">
              Affichage de {filteredFormations.length} formation(s) sur {formations.length}
            </div>
            <Pagination
              page={page}
              pageSize={pageSize}
              totalPages={totalPages}
              totalItems={filteredFormations.length}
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
                  <h2>{editingId ? "Modifier une formation" : "Ajouter une formation"}</h2>
                  <p>Domaine, formateur et participants sont lus depuis la base.</p>
                </div>
                <button className="modal-close" type="button" onClick={resetForm}>
                  <X size={18} />
                </button>
              </div>
        <aside className="crud-side-panel panel" ref={formPanelRef}>
          <div className="form-title-row">
            <div>
              <h2>{editingId ? "Modifier une formation" : "Ajouter une formation"}</h2>
              <p>Domaine, formateur et participants sont lus depuis la base.</p>
            </div>
            <div className="form-title-icon">
              <Plus size={20} />
            </div>
          </div>

          {error && <div className="form-error">{error}</div>}

          <form className="crud-form" onSubmit={handleSubmit}>
            <label>
              Intitulé de la formation
              <input name="titre" value={formData.titre} onChange={handleChange} placeholder="Ex : Audit énergétique des bâtiments" />
            </label>

            <div className="form-grid two-columns">
              <label>
                Année
                <input name="annee" type="number" value={formData.annee} onChange={handleChange} />
              </label>
              <label>
                Durée (jours)
                <input name="duree" type="number" min="1" value={formData.duree} onChange={handleChange} />
              </label>
            </div>

            <div className="form-grid two-columns">
              <label>
                Date de début
                <input name="dateDebut" type="date" value={formData.dateDebut} onChange={handleChange} />
              </label>
              <label>
                Date de fin
                <input name="dateFin" type="date" value={formData.dateFin} onChange={handleChange} />
              </label>
            </div>

            <label>
              Budget
              <input name="budget" type="number" min="0" value={formData.budget} onChange={handleChange} placeholder="7500" />
            </label>

            <label>
              Domaine
              <select name="domaineId" value={formData.domaineId} onChange={handleChange}>
                <option value="">Sélectionner un domaine</option>
                {domaines.map((domaine) => (
                  <option key={domaine.id} value={domaine.id}>
                    {domaine.libelle}
                  </option>
                ))}
              </select>
            </label>

            <label>
              Formateur
              <select name="formateurId" value={formData.formateurId} onChange={handleChange}>
                <option value="">Aucun formateur</option>
                {formateurs.map((formateur) => (
                  <option key={formateur.id} value={formateur.id}>
                    {`${formateur.prenom || ""} ${formateur.nom || ""}`.trim()}
                  </option>
                ))}
              </select>
            </label>

            <div className="participant-picker">
              <div className="participant-picker-header">
                <div>
                  <strong>Participants</strong>
                  <small>Choisissez les inscrits avec la recherche.</small>
                </div>
                <span>{formData.participantIds.length} sélectionné(s)</span>
              </div>

              <div className="search-field participant-picker-search">
                <Search size={17} />
                <input
                  value={participantSearch}
                  onChange={(event) => setParticipantSearch(event.target.value)}
                  placeholder="Rechercher un participant..."
                />
              </div>

              {selectedParticipants.length > 0 && (
                <div className="participant-chips">
                  {selectedParticipants.map((participant) => (
                    <button
                      key={participant.id}
                      type="button"
                      className="participant-chip"
                      onClick={() => toggleParticipant(participant.id)}
                      title="Retirer ce participant"
                    >
                      {`${participant.prenom || ""} ${participant.nom || ""}`.trim() || participant.email}
                      <X size={13} />
                    </button>
                  ))}
                </div>
              )}

              <div className="participant-checklist">
                {filteredParticipantOptions.map((participant) => {
                  const fullName =
                    `${participant.prenom || ""} ${participant.nom || ""}`.trim() || "Participant sans nom";
                  const checked = formData.participantIds.includes(participant.id?.toString());
                  const detail =
                    participant.email ||
                    participant.structure?.libelle ||
                    participant.profil?.libelle ||
                    "Aucun detail";

                  return (
                    <label key={participant.id} className="participant-check-row">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleParticipant(participant.id)}
                      />
                      <span>
                        <strong>{fullName}</strong>
                        <small>{detail}</small>
                      </span>
                    </label>
                  );
                })}

                {filteredParticipantOptions.length === 0 && (
                  <p className="state-message compact">Aucun participant trouvé.</p>
                )}
              </div>

              {formData.participantIds.length > 0 && (
                <button
                  type="button"
                  className="secondary-button participant-clear-button"
                  onClick={clearParticipants}
                >
                  Tout retirer
                </button>
              )}
            </div>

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

      {selectedFormation && (
        <div className="modal-backdrop" role="dialog" aria-modal="true">
          <div className="modal-panel">
            <div className="modal-header">
              <div>
                <h2>Participants</h2>
                <p>{selectedFormation.titre} - {(selectedFormation.participants || []).length} participant(s)</p>
              </div>
              <button className="modal-close" type="button" onClick={() => setSelectedFormation(null)}>
                <X size={18} />
              </button>
            </div>

            <div className="crud-table-wrap">
              <table className="crud-table">
                <thead>
                  <tr>
                    <th>Nom</th>
                    <th>Prenom</th>
                    <th>Email</th>
                    <th>Telephone</th>
                    <th>Structure</th>
                    <th>Profil</th>
                  </tr>
                </thead>
                <tbody>
                  {(selectedFormation.participants || []).map((participant) => (
                    <tr key={participant.id}>
                      <td>{participant.nom || "-"}</td>
                      <td>{participant.prenom || "-"}</td>
                      <td>{participant.email || "-"}</td>
                      <td>{participant.tel || "-"}</td>
                      <td>{participant.structure?.libelle || "-"}</td>
                      <td>{participant.profil?.libelle || "-"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {(selectedFormation.participants || []).length === 0 && (
                <p className="state-message">Aucun participant lie a cette formation.</p>
              )}
            </div>

            <div className="modal-actions">
              <button
                type="button"
                className="primary-button"
                onClick={() => exportParticipantsToExcel(selectedFormation)}
              >
                <Download size={17} />
                Exporter Excel
              </button>
            </div>
          </div>
        </div>
      )}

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

export default Formations;
