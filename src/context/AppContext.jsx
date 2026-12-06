import React, { createContext, useContext, useState, useEffect, useCallback } from "react";
import { useProgress } from "../hooks/useProgress";
import { loadUserData } from "../lib/firebase";

const AppContext = createContext(null);

export function AppProvider({ children }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [darkMode, setDarkMode] = useState(() => localStorage.getItem("mylearning_dark") === "true");
  const [userName, setUserNameState] = useState(() => localStorage.getItem("mylearning_name") || "");
  const [userDataLoading, setUserDataLoading] = useState(false);

  const progress = useProgress(userName);

  const loadAndMergeUser = useCallback(async (name) => {
    setUserDataLoading(true);
    try {
      const fbData = await loadUserData(name);
      if (fbData) {
        progress.mergeFirebaseData(fbData.sessions, fbData.wrongIds);
      }
    } catch {}
    setUserDataLoading(false);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // On first mount, load existing user's data from Firebase
  useEffect(() => {
    if (userName) {
      loadAndMergeUser(userName);
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // Called when user submits the NameModal
  const setUserName = useCallback(async (name) => {
    localStorage.setItem("mylearning_name", name);
    setUserNameState(name);
    await loadAndMergeUser(name);
  }, [loadAndMergeUser]);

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

  const value = {
    data, loading, error, darkMode, setDarkMode,
    userName, setUserName, userDataLoading,
    ...progress,
  };
  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export const useApp = () => useContext(AppContext);
