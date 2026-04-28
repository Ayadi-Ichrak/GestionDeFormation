import AdminReferenceCrud from "../components/AdminReferenceCrud";
import {
  createStructure,
  deleteStructure,
  getStructures,
  updateStructure,
} from "../services/trainingService";

function Structures() {
  return (
    <AdminReferenceCrud
      title="Structures"
      description="Gérez les structures rattachées aux participants."
      entityLabel="Structure"
      placeholder="Ex : BatiEst, Energie & Climat"
      loadItems={getStructures}
      createItem={createStructure}
      updateItem={updateStructure}
      deleteItem={deleteStructure}
    />
  );
}

export default Structures;
