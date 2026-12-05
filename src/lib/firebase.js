const DB = "https://learning-5a820-default-rtdb.firebaseio.com";

const KNOWN_UES = ["CSC300", "CSC381", "CSC384", "CSC397", "CSEC340", "DSC423", "IT231", "NET365"];

async function dbGet(path) {
  try {
    const r = await fetch(`${DB}/${path}.json`);
    if (!r.ok) return null;
    return await r.json();
  } catch {
    return null;
  }
}

async function dbSet(path, data) {
  await fetch(`${DB}/${path}.json`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
}

export async function updateLeaderboard(uid, name, { ueCode, score, total }) {
  const current = (await dbGet(`leaderboard/${uid}`)) || {};
  const ues = { ...(current.ues || {}) };

  if (KNOWN_UES.includes(ueCode)) {
    const prev = ues[ueCode] || { score: 0, total: 0 };
    ues[ueCode] = { score: prev.score + score, total: prev.total + total };
  }

  await dbSet(`leaderboard/${uid}`, {
    name,
    total_score: (current.total_score || 0) + score,
    total_questions: (current.total_questions || 0) + total,
    last_updated: new Date().toISOString(),
    ues,
  });
}

export async function fetchLeaderboard() {
  return (await dbGet("leaderboard")) || {};
}
