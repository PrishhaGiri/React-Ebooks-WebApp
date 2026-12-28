import { createContext, useContext, useEffect, useState } from "react";

const AuthContext = createContext();
const storageKey = "token";

// Read expiry for the UI only. The server still verifies the signature,
// issuer, audience and expiry for every protected request.
function expiryMs(value) {
  try {
    if (typeof value !== "string") return 0;
    const payload = value.split(".")[1];
    if (!payload) return 0;
    const data = JSON.parse(atob(payload.replace(/-/g, "+").replace(/_/g, "/")));
    return Number.isFinite(data.exp) ? data.exp * 1000 : 0;
  } catch { return 0; }
}
function currentToken() {
  try {
    const value = localStorage.getItem(storageKey);
    return expiryMs(value) > Date.now() ? value : null;
  } catch { return null; }
}

export const AuthProvider = ({ children }) => {
  const [token, setToken] = useState(currentToken);
  const login = (value) => {
    if (expiryMs(value) <= Date.now()) throw new Error("Invalid sign-in session.");
    try { localStorage.setItem(storageKey, value); } catch {}
    setToken(value);
  };
  const logout = () => {
    try { localStorage.removeItem(storageKey); } catch {}
    setToken(null);
  };

  useEffect(() => {
    if (!token) {
      // Remove old non-expiring or expired tokens without deleting a newer
      // valid session written by another browser tab.
      try {
        if (expiryMs(localStorage.getItem(storageKey)) <= Date.now()) {
          localStorage.removeItem(storageKey);
        }
      } catch {}
      return;
    }
    const expire = () => {
      if (expiryMs(token) <= Date.now()) {
        try {
          if (localStorage.getItem(storageKey) === token) localStorage.removeItem(storageKey);
        } catch {}
        setToken(previous => previous === token ? null : previous);
      }
    };
    const timer = setTimeout(expire, Math.max(0, Math.min(2147483647, expiryMs(token) - Date.now() + 50)));
    window.addEventListener("focus", expire);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("focus", expire);
    };
  }, [token]);

  useEffect(() => {
    function sync(event) {
      if (event.key === storageKey || event.key === null) setToken(currentToken());
    }
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);

  return <AuthContext.Provider value={{ login, token, logout }}>{children}</AuthContext.Provider>;
};

export const useAuth = () => useContext(AuthContext);
