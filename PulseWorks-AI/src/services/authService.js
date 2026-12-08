import { db } from "./http";

export const registerUser = (fullName, email, password) => db.post("/auth/register", { fullName, email, password }).then((r) => r.data);
export const loginUser = (email, password) => db.post("/auth/login", { email, password }).then((r) => r.data);
export const logoutUser = () => db.post("/auth/logout").then((r) => r.data);
export const getMe = () => db.get("/auth/me").then((r) => r.data.user);
export const updateName = (fullName) => db.put("/auth/me", { fullName }).then((r) => r.data.user);
export const changePassword = (currentPassword, newPassword) => db.put("/auth/password", { currentPassword, newPassword }).then((r) => r.data);
export const uploadProfileImage = (file) => {
  const form = new FormData();
  form.append("image", file);
  return db.post("/auth/profile-image", form).then((r) => r.data.user);
};
export const deleteProfileImage = () => db.delete("/auth/profile-image").then((r) => r.data.user);
