import api from "../api/axiosConfig";

export const login = async (email, password) => {
  localStorage.removeItem("token");

  const response = await api.post("/auth/login", {
    email: email.trim(),
    password: password.trim(),
  });

  return response.data;
};

export const register = async (user, role = "ROLE_USER") => {
  const response = await api.post(`/auth/register?role=${role}`, user);
  return response.data;
};
