import AdminReferenceCrud from "../components/AdminReferenceCrud";
import {
  createDomaine,
  deleteDomaine,
  getDomaines,
  updateDomaine,
} from "../services/trainingService";

function Domaines() {
  return (
    <AdminReferenceCrud
      title="Domaines"
      description="Gérez les domaines de formation utilisés dans le catalogue."
      entityLabel="Domaine"
      placeholder="Ex : QHSE, Energie & Climat"
      loadItems={getDomaines}
      createItem={createDomaine}
      updateItem={updateDomaine}
      deleteItem={deleteDomaine}
    />
  );
}

export default Domaines;
