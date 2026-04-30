import api from "../api/axiosConfig";

export const getParticipants = async () => {
  const response = await api.get("/participants");
  return response.data;
};

export const createParticipant = async (participant) => {
  const response = await api.post("/participants", participant);
  return response.data;
};

export const updateParticipant = async (id, participant) => {
  const response = await api.put(`/participants/${id}`, participant);
  return response.data;
};

export const deleteParticipant = async (id) => {
  const response = await api.delete(`/participants/${id}`);
  return response.data;
};

export const getParticipantStructures = async () => {
  const response = await api.get("/participants/structures");
  return response.data;
};

export const getParticipantProfils = async () => {
  const response = await api.get("/participants/profils");
  return response.data;
};

export const getFormateurs = async () => {
  const response = await api.get("/formateurs");
  return response.data;
};

export const createFormateur = async (formateur) => {
  const response = await api.post("/formateurs", formateur);
  return response.data;
};

export const updateFormateur = async (id, formateur) => {
  const response = await api.put(`/formateurs/${id}`, formateur);
  return response.data;
};

export const deleteFormateur = async (id) => {
  const response = await api.delete(`/formateurs/${id}`);
  return response.data;
};

export const getEmployeurs = async () => {
  const response = await api.get("/employeurs");
  return response.data;
};

export const createEmployeur = async (employeur) => {
  const response = await api.post("/employeurs", employeur);
  return response.data;
};

export const updateEmployeur = async (id, employeur) => {
  const response = await api.put(`/employeurs/${id}`, employeur);
  return response.data;
};

export const deleteEmployeur = async (id) => {
  const response = await api.delete(`/employeurs/${id}`);
  return response.data;
};

export const getFormations = async () => {
  const response = await api.get("/formations");
  return response.data;
};

export const getDashboardData = async () => {
  const response = await api.get("/stats/dashboard-data");
  return response.data;
};

export const createFormation = async (formation) => {
  const response = await api.post("/formations", formation);
  return response.data;
};

export const updateFormation = async (id, formation) => {
  const response = await api.put(`/formations/${id}`, formation);
  return response.data;
};

export const deleteFormation = async (id) => {
  const response = await api.delete(`/formations/${id}`);
  return response.data;
};

export const setFormationParticipants = async (id, participantIds) => {
  const response = await api.put(`/formations/${id}/participants`, participantIds);
  return response.data;
};

export const getDomaines = async () => {
  const response = await api.get("/domaines");
  return response.data;
};

export const createDomaine = async (domaine) => {
  const response = await api.post("/domaines", domaine);
  return response.data;
};

export const updateDomaine = async (id, domaine) => {
  const response = await api.put(`/domaines/${id}`, domaine);
  return response.data;
};

export const deleteDomaine = async (id) => {
  const response = await api.delete(`/domaines/${id}`);
  return response.data;
};

export const getStructures = async () => {
  const response = await api.get("/structures");
  return response.data;
};

export const createStructure = async (structure) => {
  const response = await api.post("/structures", structure);
  return response.data;
};

export const updateStructure = async (id, structure) => {
  const response = await api.put(`/structures/${id}`, structure);
  return response.data;
};

export const deleteStructure = async (id) => {
  const response = await api.delete(`/structures/${id}`);
  return response.data;
};

export const getProfils = async () => {
  const response = await api.get("/profils");
  return response.data;
};

export const createProfil = async (profil) => {
  const response = await api.post("/profils", profil);
  return response.data;
};

export const updateProfil = async (id, profil) => {
  const response = await api.put(`/profils/${id}`, profil);
  return response.data;
};

export const deleteProfil = async (id) => {
  const response = await api.delete(`/profils/${id}`);
  return response.data;
};

export const getUsers = async () => {
  const response = await api.get("/admin/users");
  return response.data;
};

export const createUser = async (user) => {
  const response = await api.post("/admin/users", user);
  return response.data;
};

export const updateUser = async (id, user) => {
  const response = await api.put(`/admin/users/${id}`, user);
  return response.data;
};

export const deleteUser = async (id) => {
  const response = await api.delete(`/admin/users/${id}`);
  return response.data;
};

export const getProfile = async () => {
  const response = await api.get("/profile");
  return response.data;
};

export const updateProfile = async (profile) => {
  const response = await api.put("/profile", profile);
  return response.data;
};
