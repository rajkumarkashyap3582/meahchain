export const saveAuth = (token, user) => {
  localStorage.setItem("token", token);
  localStorage.setItem("user", JSON.stringify(user));
};

export const getUser = () => {
  try {
    const u = localStorage.getItem("user");
    return u ? JSON.parse(u) : null;
  } catch {
    return null;
  }
};

export const getToken = () => localStorage.getItem("token");

export const logout = () => {
  localStorage.removeItem("token");
  localStorage.removeItem("user");
};

export const saveAdminAuth = (token, admin) => {
  localStorage.setItem("admin_token", token);
  localStorage.setItem("admin", JSON.stringify(admin));
};

export const getAdmin = () => {
  try {
    const a = localStorage.getItem("admin");
    return a ? JSON.parse(a) : null;
  } catch {
    return null;
  }
};

export const adminLogout = () => {
  localStorage.removeItem("admin_token");
  localStorage.removeItem("admin");
};
