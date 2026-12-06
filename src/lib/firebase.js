const DB = "https://learning-5a820-default-rtdb.firebaseio.com";
const KNOWN_UES = ["CSC300","CSC381","CSC384","CSC397","CSEC340","DSC423","IT231","NET365"];

async function req(path, method = "GET", body) {
  try {
    const opts = { method };
    if (body !== undefined) {
      opts.headers = { "Content-Type": "application/json" };
      opts.body = JSON.stringify(body);
    }
    const r = await fetch(`${DB}/${path}.json`, opts);
    if (!r.ok) return null;
    if (method === "DELETE") return true;
    const text = await r.text();
    return text === "null" ? null : JSON.parse(text);
  } catch { return null; }
}

// Load full user data from Firebase
export async function loadUserData(username) {
  const [entry, sessions, wrongIds] = await Promise.all([
    req(`leaderboard/${username}`),
    req(`users/${username}/sessions`),
    req(`users/${username}/wrong_ids`),
  ]);

  if (!entry && !sessions) return null;

  return {
    displayName: entry?.display_name || username,
    sessions: sessions
      ? Object.entries(sessions)
          .map(([k, v]) => ({ ...v, id: k, details: [] }))
          .sort((a, b) => new Date(b.date) - new Date(a.date))
      : [],
    wrongIds: Array.isArray(wrongIds) ? wrongIds : [],
  };
}

// Save a completed session + sync wrong IDs
export async function saveSessionToFirebase(username, displayName, session, wrongIdsList) {
  const current = (await req(`leaderboard/${username}`)) || {};
  const ues = { ...(current.ues || {}) };

  if (KNOWN_UES.includes(session.ue)) {
    const prev = ues[session.ue] || { score: 0, total: 0 };
    ues[session.ue] = { score: prev.score + session.score, total: prev.total + session.total };
  }

  await Promise.all([
    req(`leaderboard/${username}`, "PATCH", {
      display_name: displayName,
      total_score: (current.total_score || 0) + session.score,
      total_questions: (current.total_questions || 0) + session.total,
      ues,
      last_updated: new Date().toISOString(),
    }),
    req(`users/${username}/sessions`, "POST", {
      ue: session.ue,
      lecon: session.lecon || "",
      mode: session.mode,
      score: session.score,
      total: session.total,
      pct: session.total > 0 ? Math.round((session.score / session.total) * 100) : 0,
      date: session.date,
    }),
    req(`users/${username}/wrong_ids`, "PUT", wrongIdsList),
  ]);
}

// Returns array sorted by overall %
export async function fetchLeaderboard() {
  const data = (await req("leaderboard")) || {};
  return Object.entries(data)
    .map(([username, d]) => ({
      username,
      display_name: d.display_name || username,
      total_score: d.total_score || 0,
      total_questions: d.total_questions || 0,
      pct: d.total_questions > 0 ? Math.round((d.total_score / d.total_questions) * 100) : 0,
      ues: d.ues || {},
      last_updated: d.last_updated || "",
    }))
    .filter(u => u.total_questions > 0)
    .sort((a, b) => b.pct - a.pct || b.total_score - a.total_score);
}
