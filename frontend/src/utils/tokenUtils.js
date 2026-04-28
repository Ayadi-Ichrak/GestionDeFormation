export const saveToken = (token) => {
  localStorage.setItem("token", token);
};

export const getToken = () => {
  return localStorage.getItem("token");
};

export const removeToken = () => {
  localStorage.removeItem("token");
};

export const isAuthenticated = () => {
  return !!getToken();
};

export const logout = () => {
  removeToken();
  window.location.href = "/login";
};

export const getTokenPayload = () => {
  const token = getToken();

  if (!token) {
    return null;
  }

  try {
    const payload = token.split(".")[1];
    const base64 = payload.replace(/-/g, "+").replace(/_/g, "/");
    const paddedBase64 = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), "=");
    const decodedPayload = atob(paddedBase64);
    return JSON.parse(decodedPayload);
  } catch {
    return null;
  }
};

export const getUserRoles = () => {
  const payload = getTokenPayload();

  if (!payload || !payload.roles) {
    return [];
  }

  return payload.roles;
};

export const getUserEmail = () => {
  const payload = getTokenPayload();

  return payload?.sub || payload?.email || "Utilisateur connecté";
};

export const getPrimaryRole = () => {
  const roles = getUserRoles();

  if (roles.includes("ROLE_ADMIN")) {
    return "ROLE_ADMIN";
  }

  if (roles.includes("ROLE_RESPONSABLE")) {
    return "ROLE_RESPONSABLE";
  }

  if (roles.includes("ROLE_USER")) {
    return "ROLE_USER";
  }

  return "";
};

export const getPrimaryRoleLabel = () => {
  const role = getPrimaryRole();

  if (role === "ROLE_ADMIN") {
    return "Administrateur";
  }

  if (role === "ROLE_RESPONSABLE") {
    return "Responsable";
  }

  if (role === "ROLE_USER") {
    return "Utilisateur";
  }

  return "Profil";
};

export const hasRole = (allowedRoles) => {
  const userRoles = getUserRoles();
  return allowedRoles.some((role) => userRoles.includes(role));
};

export const isAdmin = () => {
  return hasRole(["ROLE_ADMIN"]);
};

export const isResponsable = () => {
  return hasRole(["ROLE_RESPONSABLE"]);
};

export const isSimpleUser = () => {
  return hasRole(["ROLE_USER"]);
};
