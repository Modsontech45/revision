import { useState, useCallback, useRef, useEffect } from "react";
import { updateLeaderboard } from "../lib/firebase";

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
  } catch {
    // quota exceeded — silent
  }
}

/*
  Progress shape:
  {
    sessions: [{ id, ue, lecon, mode, score, total, duration, date, details: [{qid, correct}] }],
    favorites: Set<qid> (stored as array),
    wrongIds: Set<qid> (stored as array),
  }
*/

export function useProgress(userId, userName) {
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

  const saveSession = useCallback((session) => {
    setProgress((prev) => {
      const wrongSet = new Set(prev.wrongIds);
      session.details.forEach(({ qid, correct }) => {
        if (!correct) wrongSet.add(qid);
        else wrongSet.delete(qid);
      });
      const next = {
        sessions: [{ ...session, id: Date.now() }, ...prev.sessions].slice(0, 200),
        favorites: prev.favorites,
        wrongIds: wrongSet,
      };
      save({ sessions: next.sessions, favorites: [...next.favorites], wrongIds: [...next.wrongIds] });
      return next;
    });

    if (userId && userNameRef.current) {
      updateLeaderboard(userId, userNameRef.current, {
        ueCode: session.ue,
        score: session.score,
        total: session.total,
      }).catch(() => {});
    }
  }, [userId]);

  const toggleFavorite = useCallback((qid) => {
    setProgress((prev) => {
      const fav = new Set(prev.favorites);
      fav.has(qid) ? fav.delete(qid) : fav.add(qid);
      const next = { ...prev, favorites: fav };
      save({ sessions: next.sessions, favorites: [...next.favorites], wrongIds: [...next.wrongIds] });
      return next;
    });
  }, []);

  // Computed stats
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

  return { progress, saveSession, toggleFavorite, getUEStats, getOverallStats };
}
