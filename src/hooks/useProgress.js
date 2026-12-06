import { useState, useCallback, useRef, useEffect } from "react";
import { saveSessionToFirebase } from "../lib/firebase";

const KEY = "mylearning_progress_v1";

function load() {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function save(data) {
  try {
    localStorage.setItem(KEY, JSON.stringify(data));
  } catch {}
}

/*
  Progress shape:
  {
    sessions: [{ id, ue, lecon, mode, score, total, duration, date, details: [{qid, correct}] }],
    favorites: Set<qid> (stored as array),
    wrongIds: Set<qid> (stored as array),
  }
*/

export function useProgress(userName) {
  const userNameRef = useRef(userName);
  useEffect(() => { userNameRef.current = userName; }, [userName]);

  const [progress, setProgress] = useState(() => {
    const p = load();
    return {
      sessions: p.sessions || [],
      favorites: new Set(p.favorites || []),
      wrongIds: new Set(p.wrongIds || []),
    };
  });

  // Called by AppContext after fetching Firebase data on login
  const mergeFirebaseData = useCallback((fbSessions, fbWrongIds) => {
    setProgress((prev) => {
      const wrongSet = new Set(fbWrongIds);
      // Merge: keep local sessions with details, add Firebase-only sessions
      const localIds = new Set(prev.sessions.map((s) => s.id));
      const fbOnly = fbSessions.filter((s) => !localIds.has(s.id));
      const merged = [...prev.sessions, ...fbOnly]
        .sort((a, b) => new Date(b.date) - new Date(a.date))
        .slice(0, 300);
      const next = { sessions: merged, favorites: prev.favorites, wrongIds: wrongSet };
      save({ sessions: next.sessions, favorites: [...next.favorites], wrongIds: [...next.wrongIds] });
      return next;
    });
  }, []);

  const saveSession = useCallback((session) => {
    // Compute new wrongIds synchronously from current progress
    // We capture them in the updater so they're correct
    let wrongIdsArray = [];

    setProgress((prev) => {
      const wrongSet = new Set(prev.wrongIds);
      session.details.forEach(({ qid, correct }) => {
        if (!correct) wrongSet.add(qid);
        else wrongSet.delete(qid);
      });
      wrongIdsArray = [...wrongSet];
      const next = {
        sessions: [{ ...session, id: Date.now() }, ...prev.sessions].slice(0, 200),
        favorites: prev.favorites,
        wrongIds: wrongSet,
      };
      save({ sessions: next.sessions, favorites: [...next.favorites], wrongIds: [...next.wrongIds] });
      return next;
    });

    // Push to Firebase after state update (slight delay ensures wrongIdsArray is populated)
    setTimeout(() => {
      const uname = userNameRef.current;
      if (uname) {
        saveSessionToFirebase(uname, uname, {
          ue: session.ue,
          lecon: session.lecon,
          mode: session.mode,
          score: session.score,
          total: session.total,
          date: session.date,
        }, wrongIdsArray).catch(() => {});
      }
    }, 0);
  }, []);

  const toggleFavorite = useCallback((qid) => {
    setProgress((prev) => {
      const fav = new Set(prev.favorites);
      fav.has(qid) ? fav.delete(qid) : fav.add(qid);
      const next = { ...prev, favorites: fav };
      save({ sessions: next.sessions, favorites: [...next.favorites], wrongIds: [...next.wrongIds] });
      return next;
    });
  }, []);

  const getUEStats = useCallback(
    (ueId) => {
      const sessions = progress.sessions.filter((s) => s.ue === ueId);
      if (!sessions.length) return { sessions: 0, bestScore: 0, avgScore: 0, lastDate: null };
      const scores = sessions.map((s) => (s.score / s.total) * 100);
      return {
        sessions: sessions.length,
        bestScore: Math.max(...scores),
        avgScore: scores.reduce((a, b) => a + b, 0) / scores.length,
        lastDate: sessions[0]?.date,
      };
    },
    [progress.sessions]
  );

  const getOverallStats = useCallback(() => {
    const s = progress.sessions;
    if (!s.length) return { total: 0, avgScore: 0, totalQuestions: 0, totalCorrect: 0 };
    const totalQ = s.reduce((a, b) => a + b.total, 0);
    const totalC = s.reduce((a, b) => a + b.score, 0);
    return {
      total: s.length,
      avgScore: totalQ ? (totalC / totalQ) * 100 : 0,
      totalQuestions: totalQ,
      totalCorrect: totalC,
    };
  }, [progress.sessions]);

  return { progress, saveSession, toggleFavorite, getUEStats, getOverallStats, mergeFirebaseData };
}
