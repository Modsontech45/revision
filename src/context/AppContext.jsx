import React, { createContext, useContext, useState, useEffect } from "react";
import { useProgress } from "../hooks/useProgress";

const AppContext = createContext(null);

export function AppProvider({ children }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [darkMode, setDarkMode] = useState(() => {
    return localStorage.getItem("mylearning_dark") === "true";
  });

  const progress = useProgress();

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

  const value = { data, loading, error, darkMode, setDarkMode, ...progress };
  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export const useApp = () => useContext(AppContext);
