import React, { useState, useEffect } from "react";
import { useSearchParams, useNavigate } from "react-router-dom";
import { Play, Settings, ChevronDown } from "lucide-react";
import { useApp } from "../context/AppContext";

function Pill({ label, active, onClick }) {
  return (
    <button
      onClick={onClick}
      className={`px-3 py-1.5 rounded-lg text-sm font-medium border transition-all ${
        active
          ? "bg-blue-600 text-white border-blue-600"
          : "bg-white dark:bg-gray-900 text-gray-600 dark:text-gray-400 border-gray-200 dark:border-gray-700 hover:border-blue-400 hover:text-blue-600"
      }`}
    >
      {label}
    </button>
  );
}

export default function QuizSetup({ onStart }) {
  const { data, progress } = useApp();
  const [params] = useSearchParams();
  const navigate = useNavigate();

  const ues = data?.ues || [];
  const allQ = data?.questions || [];

  const [ueId, setUeId] = useState(params.get("ue") || "all");
  const [leconId, setLeconId] = useState(params.get("lecon") || "all");
  const [mode, setMode] = useState(params.get("mode") || "practice");
  const [nbQ, setNbQ] = useState(20);
  const [difficulte, setDifficulte] = useState("all");
  const [timer, setTimer] = useState(0);

  // Filtered questions preview — exclude unverified (null answer)
  let filtered = allQ.filter((q) => q.bonne_reponse !== null && q.bonne_reponse !== undefined);
  if (ueId !== "all") filtered = filtered.filter((q) => q.ue === ueId);
  if (leconId !== "all") filtered = filtered.filter((q) => q.lecon_id === leconId);
  if (difficulte !== "all") filtered = filtered.filter((q) => q.difficulte === difficulte);
  if (mode === "revision") {
    const wrongSet = progress.wrongIds;
    filtered = filtered.filter((q) => wrongSet.has(q.id));
  }

  const available = filtered.length;
  const actualNb = nbQ === "all" ? available : Math.min(nbQ, available);

  // Leçons for selected UE
  const leconMap = {};
  allQ
    .filter((q) => ueId === "all" || q.ue === ueId)
    .forEach((q) => {
      leconMap[q.lecon_id] = q.lecon;
    });
  const lecons = Object.entries(leconMap).sort(([a], [b]) => a.localeCompare(b));

  useEffect(() => {
    setLeconId("all");
  }, [ueId]);

  const handleStart = () => {
    if (available === 0) return;
    onStart({
      questions: filtered,
      nbQ: nbQ === "all" ? available : Math.min(nbQ, available),
      mode,
      timer,
      ueLabel: ueId === "all" ? "Toutes les UEs" : ues.find((u) => u.id === ueId)?.code || ueId,
      leconLabel: leconId === "all" ? "Toutes les leçons" : leconMap[leconId] || leconId,
    });
  };

  return (
    <div className="p-4 md:p-6 max-w-2xl mx-auto page-enter">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white flex items-center gap-2">
          <Settings size={22} />
          Configurer un QCM
        </h1>
        <p className="text-gray-500 dark:text-gray-400 text-sm mt-1">
          {allQ.length} questions disponibles au total
        </p>
      </div>

      <div className="space-y-5">
        {/* UE */}
        <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5">
          <label className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3 block">
            Unité d'enseignement
          </label>
          <div className="flex flex-wrap gap-2">
            <Pill label="Toutes" active={ueId === "all"} onClick={() => setUeId("all")} />
            {ues.map((ue) => (
              <Pill key={ue.id} label={ue.code} active={ueId === ue.id} onClick={() => setUeId(ue.id)} />
            ))}
          </div>
        </div>

        {/* Leçon */}
        {ueId !== "all" && lecons.length > 0 && (
          <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5">
            <label className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3 block">
              Leçon
            </label>
            <div className="flex flex-wrap gap-2">
              <Pill label="Toutes" active={leconId === "all"} onClick={() => setLeconId("all")} />
              {lecons.map(([id, nom]) => (
                <Pill key={id} label={nom} active={leconId === id} onClick={() => setLeconId(id)} />
              ))}
            </div>
          </div>
        )}

        {/* Mode */}
        <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5">
          <label className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3 block">Mode</label>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {[
              { id: "practice", label: "Entraînement", desc: "Correction immédiate et explications" },
              { id: "exam", label: "Examen", desc: "Résultats affichés à la fin seulement" },
              { id: "revision", label: "Révision", desc: "Travaille vos erreurs passées" },
            ].map((m) => (
              <button
                key={m.id}
                onClick={() => setMode(m.id)}
                className={`p-3 rounded-lg border text-left transition-all ${
                  mode === m.id
                    ? "border-blue-500 bg-blue-50 dark:bg-blue-950/40"
                    : "border-gray-200 dark:border-gray-700 hover:border-blue-300"
                }`}
              >
                <div className={`text-sm font-semibold mb-0.5 ${mode === m.id ? "text-blue-600 dark:text-blue-400" : "text-gray-800 dark:text-gray-200"}`}>
                  {m.label}
                </div>
                <div className="text-xs text-gray-500 dark:text-gray-400">{m.desc}</div>
              </button>
            ))}
          </div>
        </div>

        {/* Difficulté + Nb questions */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5">
            <label className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3 block">Difficulté</label>
            <div className="flex flex-wrap gap-2">
              <Pill label="Toutes" active={difficulte === "all"} onClick={() => setDifficulte("all")} />
              <Pill label="Facile" active={difficulte === "Facile"} onClick={() => setDifficulte("Facile")} />
              <Pill label="Intermédiaire" active={difficulte === "Intermédiaire"} onClick={() => setDifficulte("Intermédiaire")} />
              <Pill label="Avancé" active={difficulte === "Avancé"} onClick={() => setDifficulte("Avancé")} />
            </div>
          </div>

          <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5">
            <label className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3 block">
              Nombre de questions ({available} disponibles)
            </label>
            <div className="flex flex-wrap gap-2">
              {[10, 20, 30, 50].filter((n) => n <= available).map((n) => (
                <Pill key={n} label={String(n)} active={nbQ === n} onClick={() => setNbQ(n)} />
              ))}
              {available > 0 && (
                <Pill label="Toutes" active={nbQ === "all"} onClick={() => setNbQ("all")} />
              )}
            </div>
          </div>
        </div>

        {/* Timer (exam only) */}
        {mode === "exam" && (
          <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5">
            <label className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-3 block">
              Minuteur (mode examen)
            </label>
            <div className="flex flex-wrap gap-2">
              <Pill label="Aucun" active={timer === 0} onClick={() => setTimer(0)} />
              <Pill label="30 min" active={timer === 30} onClick={() => setTimer(30)} />
              <Pill label="45 min" active={timer === 45} onClick={() => setTimer(45)} />
              <Pill label="60 min" active={timer === 60} onClick={() => setTimer(60)} />
              <Pill label="90 min" active={timer === 90} onClick={() => setTimer(90)} />
            </div>
          </div>
        )}

        {/* Start */}
        <div className="flex items-center justify-between">
          <div className="text-sm text-gray-500 dark:text-gray-400">
            {available === 0 ? (
              <span className="text-red-500">Aucune question pour ces filtres.</span>
            ) : (
              <span>
                {actualNb} question{actualNb > 1 ? "s" : ""} sélectionnées
              </span>
            )}
          </div>
          <button
            disabled={available === 0}
            onClick={handleStart}
            className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-40 disabled:cursor-not-allowed text-white px-6 py-2.5 rounded-lg text-sm font-semibold transition-colors"
          >
            <Play size={15} />
            Commencer
          </button>
        </div>
      </div>
    </div>
  );
}
