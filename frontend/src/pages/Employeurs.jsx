import AdminReferenceCrud from "../components/AdminReferenceCrud";
import {
  createEmployeur,
  deleteEmployeur,
  getEmployeurs,
  updateEmployeur,
} from "../services/trainingService";

function Employeurs() {
  return (
    <AdminReferenceCrud
      title="Employeurs"
      description="Gerez les organismes employeurs utilises pour les formateurs externes."
      entityLabel="Employeur"
      placeholder="Ex : QHSE Consulting, Green Archi"
      loadItems={getEmployeurs}
      createItem={createEmployeur}
      updateItem={updateEmployeur}
      deleteItem={deleteEmployeur}
      getLabel={(item) => item.nomEmployeur || ""}
      buildPayload={(value) => ({ nomEmployeur: value })}
    />
  );
}

export default Employeurs;
