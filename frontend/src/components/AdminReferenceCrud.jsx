import { useEffect, useMemo, useState } from "react";
import { Edit3, Plus, Search, Trash2 } from "lucide-react";
import Pagination, { usePagination } from "./Pagination";

const initialForm = { libelle: "" };

function sortById(items) {
  return [...items].sort((a, b) => Number(a.id || 0) - Number(b.id || 0));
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
    return "Connexion impossible au backend. Verifiez que Spring Boot est lance.";
  }

  return fallbackMessage;
}

function AdminReferenceCrud({
  title,
  description,
  entityLabel,
  placeholder,
  loadItems,
  createItem,
  updateItem,
  deleteItem,
  getLabel = (item) => item.libelle,
  buildPayload = (value) => ({ libelle: value }),
}) {
  const [items, setItems] = useState([]);
  const [formData, setFormData] = useState(initialForm);
  const [editingId, setEditingId] = useState(null);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const loadData = async () => {
    setLoading(true);
    setError("");

    try {
      const data = await loadItems();
      setItems(sortById(data || []));
    } catch (err) {
      setError(
        getRequestError(
          err,
          `Impossible de charger les ${entityLabel.toLowerCase()}s depuis le backend.`
        )
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const filteredItems = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase();

    if (!normalizedSearch) {
      return sortById(items);
    }

    return sortById(
      items.filter((item) => getLabel(item).toLowerCase().includes(normalizedSearch))
    );
  }, [items, search, getLabel]);

  const {
    page,
    pageSize,
    totalPages,
    paginatedItems,
    setPage,
    setPageSize,
    resetPage,
  } = usePagination(filteredItems, 10);

  useEffect(() => {
    resetPage();
  }, [search]);

  const resetForm = () => {
    setFormData(initialForm);
    setEditingId(null);
    setError("");
  };

  const handleEdit = (item) => {
    setEditingId(item.id);
    setFormData({ libelle: getLabel(item) });
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");

    const value = formData.libelle.trim();

    if (!value) {
      setError(`Veuillez renseigner le libelle du ${entityLabel.toLowerCase()}.`);
      return;
    }

    setSaving(true);

    try {
      if (editingId) {
        await updateItem(editingId, buildPayload(value));
      } else {
        await createItem(buildPayload(value));
      }

      resetForm();
      await loadData();
    } catch (err) {
      setError(
        getRequestError(
          err,
          "Enregistrement impossible. Verifiez si ce libelle existe deja."
        )
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (item) => {
    const confirmed = window.confirm(`Supprimer "${getLabel(item)}" ?`);

    if (!confirmed) {
      return;
    }

    try {
      await deleteItem(item.id);
      await loadData();
    } catch (err) {
      setError(
        getRequestError(
          err,
          "Suppression impossible. Cet element est peut-etre utilise ailleurs."
        )
      );
    }
  };

  return (
    <div className="crud-page admin-reference-page">
      <div className="page-heading">
        <h1>{title}</h1>
        <p>{description}</p>
      </div>

      <section className="crud-layout admin-reference-layout">
        <div className="crud-main">
          <div className="crud-toolbar panel">
            <div className="search-field wide">
              <Search size={19} />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder={`Rechercher un ${entityLabel.toLowerCase()}...`}
              />
            </div>
          </div>

          <div className="crud-table-card panel">
            {loading ? (
              <p className="state-message">Chargement...</p>
            ) : (
              <div className="crud-table-wrap">
                <table className="crud-table admin-reference-table">
                  <thead>
                    <tr>
                      <th>ID</th>
                      <th>Libelle</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {paginatedItems.map((item) => (
                      <tr key={item.id}>
                        <td>{item.id}</td>
                        <td>{getLabel(item)}</td>
                        <td>
                          <div className="table-actions">
                            <button type="button" onClick={() => handleEdit(item)}>
                              <Edit3 size={16} />
                            </button>
                            <button type="button" onClick={() => handleDelete(item)}>
                              <Trash2 size={16} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                {filteredItems.length === 0 && (
                  <p className="state-message">Aucun element trouve.</p>
                )}
              </div>
            )}

            <div className="table-footer">
              Affichage de {filteredItems.length} element(s) sur {items.length}
            </div>
            <Pagination
              page={page}
              pageSize={pageSize}
              totalPages={totalPages}
              totalItems={filteredItems.length}
              onPageChange={setPage}
              onPageSizeChange={setPageSize}
            />
          </div>
        </div>

        <aside className="crud-side-panel panel">
          <div className="form-title-row">
            <div>
              <h2>{editingId ? `Modifier un ${entityLabel.toLowerCase()}` : `Ajouter un ${entityLabel.toLowerCase()}`}</h2>
              <p>Cette donnee sera utilisee dans les formulaires du centre.</p>
            </div>
            <div className="form-title-icon">
              <Plus size={20} />
            </div>
          </div>

          {error && <div className="form-error">{error}</div>}

          <form className="crud-form" onSubmit={handleSubmit}>
            <label>
              Libelle
              <input
                value={formData.libelle}
                onChange={(event) => setFormData({ libelle: event.target.value })}
                placeholder={placeholder}
              />
            </label>

            <div className="form-actions">
              {editingId && (
                <button className="secondary-button" type="button" onClick={resetForm}>
                  Annuler
                </button>
              )}
              <button className="primary-button" type="submit" disabled={saving}>
                {saving ? "Enregistrement..." : editingId ? "Mettre a jour" : "Ajouter"}
              </button>
            </div>
          </form>
        </aside>
      </section>
    </div>
  );
}

export default AdminReferenceCrud;
