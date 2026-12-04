import React from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { ArrowLeft, Play, BookOpen, ChevronRight, Trophy, Target, Clock } from "lucide-react";
import { useApp } from "../context/AppContext";

function LessonCard({ lecon, questions, onStart, sessionStats }) {
  const pct = sessionStats ? Math.round(sessionStats.avgScore) : null;

  return (
    <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5 hover:border-blue-200 dark:hover:border-blue-800 hover:shadow-sm transition-all">
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1">
          <div className="font-semibold text-gray-900 dark:text-white text-sm">{lecon.nom}</div>
          <div className="text-xs text-gray-500 dark:text-gray-400 mt-1">
            {questions.length} question{questions.length > 1 ? "s" : ""}
          </div>
          {pct !== null && (
            <div className="mt-2 flex items-center gap-2">
              <div className="flex-1 h-1.5 bg-gray-100 dark:bg-gray-800 rounded-full overflow-hidden">
                <div
                  className="h-full rounded-full"
                  style={{
                    width: `${pct}%`,
                    background: pct >= 75 ? "#10b981" : pct >= 50 ? "#f59e0b" : "#ef4444",
                  }}
                />
              </div>
              <span className={`text-xs font-semibold ${pct >= 75 ? "text-emerald-500" : pct >= 50 ? "text-amber-500" : "text-red-400"}`}>
                {pct}%
              </span>
            </div>
          )}
        </div>
        <div className="flex gap-2 flex-shrink-0">
          <button
            onClick={() => onStart({ lecon_id: lecon.id, mode: "practice" })}
            title="Entraînement"
            className="p-2 bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 rounded-lg hover:bg-blue-100 dark:hover:bg-blue-900/50 transition-colors"
          >
            <Play size={14} />
          </button>
          <button
            onClick={() => onStart({ lecon_id: lecon.id, mode: "exam" })}
            title="Mode examen"
            className="p-2 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-600 dark:text-indigo-400 rounded-lg hover:bg-indigo-100 transition-colors"
          >
            <Trophy size={14} />
          </button>
        </div>
      </div>
    </div>
  );
}

export default function UEPage() {
  const { ueId } = useParams();
  const navigate = useNavigate();
  const { data, loading, getUEStats, progress } = useApp();

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500" />
    </div>
  );

  const ue = data?.ues?.find((u) => u.id === ueId);
  if (!ue) return (
    <div className="p-6">
      <div className="text-center py-16 text-gray-500">UE introuvable.</div>
    </div>
  );

  const allQuestions = (data?.questions || []).filter((q) => q.ue === ueId);
  const stats = getUEStats(ueId);

  const leconMap = {};
  allQuestions.forEach((q) => {
    if (!leconMap[q.lecon_id]) {
      leconMap[q.lecon_id] = { id: q.lecon_id, nom: q.lecon, questions: [] };
    }
    leconMap[q.lecon_id].questions.push(q);
  });
  const lecons = Object.values(leconMap).sort((a, b) => a.id.localeCompare(b.id));

  // Session stats per lesson
  const leconStats = {};
  progress.sessions
    .filter((s) => s.ue === ueId)
    .forEach((s) => {
      if (!leconStats[s.lecon]) leconStats[s.lecon] = { sessions: [], avgScore: 0 };
      leconStats[s.lecon].sessions.push(s);
    });
  Object.values(leconStats).forEach((ls) => {
    const scores = ls.sessions.map((s) => (s.score / s.total) * 100);
    ls.avgScore = scores.reduce((a, b) => a + b, 0) / scores.length;
  });

  const handleStart = ({ lecon_id, mode }) => {
    navigate(`/quiz?ue=${ueId}&lecon=${lecon_id}&mode=${mode}`);
  };

  return (
    <div className="p-4 md:p-6 max-w-5xl mx-auto space-y-6 page-enter">
      {/* Back */}
      <Link to="/" className="flex items-center gap-2 text-sm text-gray-500 hover:text-gray-900 dark:hover:text-white transition-colors">
        <ArrowLeft size={15} />
        Tableau de bord
      </Link>

      {/* Header */}
      <div
        className="rounded-xl p-6 text-white relative overflow-hidden"
        style={{ background: `linear-gradient(135deg, ${ue.couleur}, ${ue.couleur}bb)` }}
      >
        <div className="absolute top-0 right-0 text-7xl opacity-10 leading-none p-4">{ue.icone}</div>
        <div className="relative">
          <div className="text-sm font-medium opacity-80 mb-1">{ue.code}</div>
          <h1 className="text-2xl font-bold mb-2">{ue.nom}</h1>
          <p className="text-sm opacity-80 max-w-xl">{ue.description}</p>
          <div className="flex flex-wrap gap-4 mt-4 text-sm">
            <div className="flex items-center gap-1.5 opacity-90">
              <BookOpen size={14} />
              <span>{lecons.length} leçons</span>
            </div>
            <div className="flex items-center gap-1.5 opacity-90">
              <Target size={14} />
              <span>{allQuestions.length} questions</span>
            </div>
            {stats.sessions > 0 && (
              <div className="flex items-center gap-1.5 opacity-90">
                <Trophy size={14} />
                <span>Meilleur score : {Math.round(stats.bestScore)}%</span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Quick launch */}
      <div className="flex flex-wrap gap-3">
        <button
          onClick={() => navigate(`/quiz?ue=${ueId}&mode=practice`)}
          className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2.5 rounded-lg text-sm font-semibold transition-colors"
        >
          <Play size={14} />
          Pratiquer toute l'UE
        </button>
        <button
          onClick={() => navigate(`/quiz?ue=${ueId}&mode=exam`)}
          className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2.5 rounded-lg text-sm font-semibold transition-colors"
        >
          <Trophy size={14} />
          Mode examen
        </button>
        <button
          onClick={() => navigate(`/quiz?ue=${ueId}&mode=revision`)}
          className="flex items-center gap-2 border border-amber-300 dark:border-amber-700 text-amber-700 dark:text-amber-300 hover:bg-amber-50 dark:hover:bg-amber-950/30 px-4 py-2.5 rounded-lg text-sm font-semibold transition-colors"
        >
          <BookOpen size={14} />
          Révision des erreurs
        </button>
      </div>

      {/* Lessons */}
      <div>
        <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
          Leçons ({lecons.length})
        </h2>
        <div className="space-y-3">
          {lecons.map((lecon) => (
            <LessonCard
              key={lecon.id}
              lecon={lecon}
              questions={lecon.questions}
              onStart={handleStart}
              sessionStats={leconStats[lecon.id]}
            />
          ))}
        </div>
      </div>

      {/* Session history */}
      {stats.sessions > 0 && (
        <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5">
          <h2 className="text-base font-semibold text-gray-900 dark:text-white mb-4">
            Historique des sessions ({stats.sessions})
          </h2>
          <div className="space-y-1">
            {progress.sessions
              .filter((s) => s.ue === ueId)
              .slice(0, 10)
              .map((s) => {
                const pct = Math.round((s.score / s.total) * 100);
                const modeLabel = { practice: "Entraînement", exam: "Examen", revision: "Révision" }[s.mode] || s.mode;
                return (
                  <div key={s.id} className="flex items-center justify-between py-2.5 border-b border-gray-100 dark:border-gray-800 last:border-0">
                    <div>
                      <div className="text-sm text-gray-700 dark:text-gray-300">{modeLabel} · {s.lecon || "Toute l'UE"}</div>
                      <div className="text-xs text-gray-400">{new Date(s.date).toLocaleString("fr-FR")}</div>
                    </div>
                    <div className={`text-sm font-semibold px-2.5 py-1 rounded-full ${
                      pct >= 75 ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-400"
                      : pct >= 50 ? "bg-amber-100 text-amber-700 dark:bg-amber-950/50 dark:text-amber-400"
                      : "bg-red-100 text-red-700 dark:bg-red-950/50 dark:text-red-400"
                    }`}>
                      {s.score}/{s.total} ({pct}%)
                    </div>
                  </div>
                );
              })}
          </div>
        </div>
      )}
    </div>
  );
}
