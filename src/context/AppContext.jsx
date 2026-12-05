import React, { createContext, useContext, useState, useEffect } from "react";
import { useProgress } from "../hooks/useProgress";

const AppContext = createContext(null);

function getOrCreateUserId() {
  let id = localStorage.getItem("mylearning_uid");
  if (!id) {
    id = typeof crypto !== "undefined" && crypto.randomUUID
      ? crypto.randomUUID()
      : Math.random().toString(36).slice(2) + Date.now().toString(36);
    localStorage.setItem("mylearning_uid", id);
  }
  return id;
}

export function AppProvider({ children }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [darkMode, setDarkMode] = useState(() => {
    return localStorage.getItem("mylearning_dark") === "true";
  });
  const [userId] = useState(getOrCreateUserId);
  const [userName, setUserNameState] = useState(() => localStorage.getItem("mylearning_name") || "");

  const setUserName = (name) => {
    const trimmed = name.trim();
    localStorage.setItem("mylearning_name", trimmed);
    setUserNameState(trimmed);
  };

  const progress = useProgress(userId, userName);

  useEffect(() => {
    fetch("/data/ues.json")
      .then((r) => r.json())
      .then((d) => { setData(d); setLoading(false); })
      .catch((e) => { setError(e.message); setLoading(false); });
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", darkMode);
    localStorage.setItem("mylearning_dark", darkMode);
  }, [darkMode]);

  const value = { data, loading, error, darkMode, setDarkMode, userId, userName, setUserName, ...progress };
  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export const useApp = () => useContext(AppContext);
