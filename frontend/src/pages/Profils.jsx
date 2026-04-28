import AdminReferenceCrud from "../components/AdminReferenceCrud";
import {
  createProfil,
  deleteProfil,
  getProfils,
  updateProfil,
} from "../services/trainingService";

function Profils() {
  return (
    <AdminReferenceCrud
      title="Profils"
      description="Gérez les profils métiers des participants : technicien, ingénieur, responsable..."
      entityLabel="Profil"
      placeholder="Ex : Ingénieur, Technicien"
      loadItems={getProfils}
      createItem={createProfil}
      updateItem={updateProfil}
      deleteItem={deleteProfil}
    />
  );
}

export default Profils;
