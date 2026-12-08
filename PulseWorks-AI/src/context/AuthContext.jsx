import { createContext, useCallback, useContext, useEffect, useState } from "react";
import * as auth from "@/services/authService";

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [booting, setBooting] = useState(true); // checking if the login cookie is still good

  // When the page opens, ask the server who the cookie belongs to
  useEffect(() => {
    auth.getMe().then(setUser).catch(() => setUser(null)).finally(() => setBooting(false));
  }, []);

  // The API client tells us when the token has expired
  useEffect(() => {
    const out = () => setUser(null);
    window.addEventListener("pulseworks:logout", out);
    return () => window.removeEventListener("pulseworks:logout", out);
  }, []);

  const finish = ({ user: u }) => setUser(u);
  const login = useCallback((email, password) => auth.loginUser(email, password).then(finish), []);
  const register = useCallback((fullName, email, password) => auth.registerUser(fullName, email, password).then(finish), []);
  const logout = useCallback(async () => { try { await auth.logoutUser(); } catch { /* the cookie may already be gone */ } setUser(null); }, []);

  // Name, then picture (upload or remove), each with its own API call
  const updateProfile = useCallback(async ({ fullName, file, removeImage }) => {
    let u = user;
    if (fullName && fullName !== user.fullName) u = await auth.updateName(fullName);
    if (file) u = await auth.uploadProfileImage(file);
    else if (removeImage && user.avatarUrl) u = await auth.deleteProfileImage();
    setUser(u);
  }, [user]);

  return (
    <AuthContext.Provider value={{ user, booting, isAdmin: user?.role === "admin", isManager: user?.role === "manager", canManage: user?.role === "admin" || user?.role === "manager", login, register, logout, updateProfile, changePassword: auth.changePassword }}>
      {children}
    </AuthContext.Provider>
  );
}
