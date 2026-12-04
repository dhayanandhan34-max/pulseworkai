import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { tokenStore } from "@/services/http";
import * as auth from "@/services/authService";

const AuthContext = createContext(null);
export const useAuth = () => useContext(AuthContext);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [booting, setBooting] = useState(() => !!tokenStore.get()); // checking a saved login

  // When the page opens, ask the server if the saved token is still good
  useEffect(() => {
    if (!tokenStore.get()) return;
    auth.getMe().then(setUser).catch(() => tokenStore.clear()).finally(() => setBooting(false));
  }, []);

  // The API client tells us when the token has expired
  useEffect(() => {
    const out = () => setUser(null);
    window.addEventListener("pulseworks:logout", out);
    return () => window.removeEventListener("pulseworks:logout", out);
  }, []);

  const finish = ({ token, user: u }) => { tokenStore.set(token); setUser(u); };
  const login = useCallback((email, password) => auth.loginUser(email, password).then(finish), []);
  const register = useCallback((fullName, email, password) => auth.registerUser(fullName, email, password).then(finish), []);
  const logout = useCallback(() => { tokenStore.clear(); setUser(null); }, []);

  // Name, then picture (upload or remove), each with its own API call
  const updateProfile = useCallback(async ({ fullName, file, removeImage }) => {
    let u = user;
    if (fullName && fullName !== user.fullName) u = await auth.updateName(fullName);
    if (file) u = await auth.uploadProfileImage(file);
    else if (removeImage && user.avatarUrl) u = await auth.deleteProfileImage();
    setUser(u);
  }, [user]);

  return (
    <AuthContext.Provider value={{ user, booting, isAdmin: user?.role === "admin", login, register, logout, updateProfile, changePassword: auth.changePassword }}>
      {children}
    </AuthContext.Provider>
  );
}
