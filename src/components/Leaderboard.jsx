import React, { useState, useEffect } from "react";
import { Trophy, RefreshCw } from "lucide-react";
import { fetchLeaderboard } from "../lib/firebase";
import { useApp } from "../context/AppContext";

const UE_COLORS = {
  CSC381: "#6366f1", CSC397: "#8b5cf6", CSEC340: "#ef4444",
  DSC423: "#10b981", NET365: "#3b82f6", CSC300: "#f59e0b",
  CSC384: "#ec4899", IT231: "#14b8a6",
};

const KNOWN_UES = ["CSC381", "CSC397", "CSEC340", "DSC423", "NET365", "CSC300", "CSC384", "IT231"];

function medal(rank) {
  if (rank === 1) return "🥇";
  if (rank === 2) return "🥈";
  if (rank === 3) return "🥉";
  return null;
}

function RankRow({ entry, rank, isMe }) {
  const m = medal(rank);
  return (
    <div className={`flex items-center gap-4 p-4 rounded-xl border transition-all ${
      isMe
        ? "border-blue-400 bg-blue-50 dark:bg-blue-950/30 dark:border-blue-700"
        : "border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900"
    }`}>
      <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold text-sm flex-shrink-0 ${
        m
          ? "bg-transparent text-2xl"
          : "bg-gray-100 dark:bg-gray-800 text-gray-500 dark:text-gray-400"
      }`}>
        {m || rank}
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="font-semibold text-gray-900 dark:text-white truncate">{entry.name}</span>
          {isMe && (
            <span className="text-xs bg-blue-100 dark:bg-blue-900/50 text-blue-600 dark:text-blue-400 px-2 py-0.5 rounded-full font-medium flex-shrink-0">
              Moi
            </span>
          )}
        </div>
        <div className="text-xs text-gray-400 mt-0.5">
          {entry.score} correctes / {entry.total} répondues
        </div>
      </div>

      <div className="text-right flex-shrink-0">
        <div className={`text-xl font-extrabold ${
          entry.pct >= 80 ? "text-emerald-500"
          : entry.pct >= 60 ? "text-amber-500"
          : "text-red-400"
        }`}>
          {entry.pct}%
        </div>
      </div>
    </div>
  );
}

export default function Leaderboard() {
  const { userId } = useApp();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [tab, setTab] = useState("overall");

  const load = () => {
    setLoading(true);
    setError(false);
    fetchLeaderboard()
      .then((d) => { setData(d); setLoading(false); })
      .catch(() => { setError(true); setLoading(false); });
  };

  useEffect(() => { load(); }, []);

  const getOverallRanking = () => {
    if (!data) return [];
    return Object.entries(data)
      .map(([uid, d]) => ({
        uid, name: d.name || "Anonyme",
        score: d.total_score || 0,
        total: d.total_questions || 0,
        pct: d.total_questions > 0 ? Math.round((d.total_score / d.total_questions) * 100) : 0,
      }))
      .filter((e) => e.total > 0)
      .sort((a, b) => b.pct - a.pct || b.score - a.score);
  };

  const getUERanking = (ue) => {
    if (!data) return [];
    return Object.entries(data)
      .filter(([, d]) => d.ues && d.ues[ue] && d.ues[ue].total > 0)
      .map(([uid, d]) => ({
        uid, name: d.name || "Anonyme",
        score: d.ues[ue].score,
        total: d.ues[ue].total,
        pct: Math.round((d.ues[ue].score / d.ues[ue].total) * 100),
      }))
      .sort((a, b) => b.pct - a.pct || b.score - a.score);
  };

  const availableUEs = data
    ? KNOWN_UES.filter((ue) => Object.values(data).some((d) => d.ues && d.ues[ue] && d.ues[ue].total > 0))
    : [];

  const ranking = tab === "overall" ? getOverallRanking() : getUERanking(tab);
  const myRank = ranking.findIndex((e) => e.uid === userId) + 1;

  return (
    <div className="p-4 md:p-6 max-w-3xl mx-auto page-enter">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
            <Trophy size={22} className="text-yellow-500" />
            Classement
          </h1>
          <p className="text-gray-500 dark:text-gray-400 text-sm mt-1">
            Les meilleurs étudiants de Revision IPNET
          </p>
        </div>
        <button
          onClick={load}
          disabled={loading}
          className="p-2 rounded-lg border border-gray-200 dark:border-gray-700 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors disabled:opacity-40"
          title="Actualiser"
        >
          <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
        </button>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 flex-wrap mb-6">
        <button
          onClick={() => setTab("overall")}
          className={`px-4 py-2 rounded-lg text-sm font-medium transition-all border ${
            tab === "overall"
              ? "bg-blue-600 text-white border-blue-600"
              : "bg-white dark:bg-gray-900 text-gray-600 dark:text-gray-400 border-gray-200 dark:border-gray-700 hover:border-blue-400"
          }`}
        >
          Global
        </button>
        {availableUEs.map((ue) => (
          <button
            key={ue}
            onClick={() => setTab(ue)}
            className={`px-4 py-2 rounded-lg text-sm font-medium transition-all border ${
              tab === ue ? "text-white border-transparent" : "bg-white dark:bg-gray-900 text-gray-600 dark:text-gray-400 border-gray-200 dark:border-gray-700 hover:border-blue-400"
            }`}
            style={tab === ue ? { background: UE_COLORS[ue] || "#6366f1" } : {}}
          >
            {ue}
          </button>
        ))}
      </div>

      {/* Content */}
      {loading ? (
        <div className="text-center py-16 text-gray-400">
          <div className="inline-block w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin mb-3" />
          <div className="text-sm">Chargement du classement...</div>
        </div>
      ) : error ? (
        <div className="text-center py-16">
          <div className="text-gray-500 dark:text-gray-400 font-medium">Impossible de charger le classement.</div>
          <div className="text-gray-400 text-sm mt-1">Vérifiez votre connexion ou les règles Firebase.</div>
          <button onClick={load} className="mt-4 text-sm text-blue-500 hover:underline">Réessayer</button>
        </div>
      ) : ranking.length === 0 ? (
        <div className="text-center py-16">
          <Trophy size={48} className="text-gray-200 dark:text-gray-700 mx-auto mb-3" />
          <div className="text-gray-500 dark:text-gray-400 font-medium">Aucun étudiant dans ce classement.</div>
          <div className="text-gray-400 text-sm mt-1">Soyez le premier à faire un QCM !</div>
        </div>
      ) : (
        <>
          <div className="space-y-3">
            {ranking.map((entry, i) => (
              <RankRow key={entry.uid} entry={entry} rank={i + 1} isMe={entry.uid === userId} />
            ))}
          </div>

          {myRank === 0 && (
            <div className="mt-5 text-center text-sm text-gray-400 bg-gray-50 dark:bg-gray-800/50 rounded-xl py-3 px-4">
              Vous n'apparaissez pas encore dans ce classement — faites un QCM pour y figurer !
            </div>
          )}
          {myRank > 0 && (
            <div className="mt-5 text-center text-sm text-blue-600 dark:text-blue-400 font-medium">
              Votre rang : #{myRank} sur {ranking.length} étudiant{ranking.length > 1 ? "s" : ""}
            </div>
          )}
        </>
      )}
    </div>
  );
}
