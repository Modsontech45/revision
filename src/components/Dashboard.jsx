import React from "react";
import { Link } from "react-router-dom";
import { BookOpen, Trophy, Target, TrendingUp, ChevronRight, Play, AlertCircle } from "lucide-react";
import { useApp } from "../context/AppContext";
import { RadialBarChart, RadialBar, ResponsiveContainer, PieChart, Pie, Cell, Tooltip } from "recharts";

function StatCard({ icon: Icon, label, value, sub, color }) {
  return (
    <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5 flex items-start gap-4">
      <div className={`p-2.5 rounded-lg ${color}`}>
        <Icon size={20} className="text-white" />
      </div>
      <div>
        <div className="text-2xl font-bold text-gray-900 dark:text-white">{value}</div>
        <div className="text-sm font-medium text-gray-600 dark:text-gray-400">{label}</div>
        {sub && <div className="text-xs text-gray-400 mt-0.5">{sub}</div>}
      </div>
    </div>
  );
}

function UECard({ ue, stats }) {
  const pct = stats.sessions > 0 ? Math.round(stats.avgScore) : null;

  return (
    <Link
      to={`/ue/${ue.id}`}
      className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5 hover:shadow-md hover:border-blue-200 dark:hover:border-blue-800 transition-all group"
    >
      <div className="flex items-start justify-between mb-3">
        <div
          className="w-10 h-10 rounded-lg flex items-center justify-center text-xl"
          style={{ background: ue.couleur + "20", border: `1px solid ${ue.couleur}40` }}
        >
          {ue.icone}
        </div>
        <ChevronRight size={16} className="text-gray-400 group-hover:text-blue-500 transition-colors mt-1" />
      </div>
      <div className="font-semibold text-sm text-gray-900 dark:text-white mb-0.5">{ue.code}</div>
      <div className="text-xs text-gray-500 dark:text-gray-400 mb-3 line-clamp-2">{ue.nom}</div>

      <div className="flex items-center justify-between text-xs text-gray-500 dark:text-gray-400 mb-2">
        <span>{ue.nb_lecons} leçons · {ue.nb_questions} questions</span>
        {pct !== null && (
          <span className={`font-semibold ${pct >= 75 ? "text-emerald-500" : pct >= 50 ? "text-amber-500" : "text-red-400"}`}>
            {pct}%
          </span>
        )}
      </div>

      {/* Progress bar */}
      <div className="h-1.5 bg-gray-100 dark:bg-gray-800 rounded-full overflow-hidden">
        {pct !== null ? (
          <div
            className="h-full rounded-full transition-all"
            style={{
              width: `${pct}%`,
              background: pct >= 75 ? "#10b981" : pct >= 50 ? "#f59e0b" : "#ef4444",
            }}
          />
        ) : (
          <div className="h-full w-0 rounded-full" />
        )}
      </div>
      {stats.sessions === 0 && (
        <div className="text-xs text-gray-400 mt-2">Pas encore pratiqué</div>
      )}
    </Link>
  );
}

function RecentSession({ session }) {
  const pct = Math.round((session.score / session.total) * 100);
  const modeLabel = { practice: "Entraînement", exam: "Examen", revision: "Révision" }[session.mode] || session.mode;
  const date = new Date(session.date);

  return (
    <div className="flex items-center justify-between py-3 border-b border-gray-100 dark:border-gray-800 last:border-0">
      <div>
        <div className="text-sm font-medium text-gray-900 dark:text-white">
          {session.ue} — {session.lecon || "Toute l'UE"}
        </div>
        <div className="text-xs text-gray-500 dark:text-gray-400">
          {modeLabel} · {date.toLocaleDateString("fr-FR", { day: "numeric", month: "short" })}
        </div>
      </div>
      <div className={`text-sm font-bold px-2.5 py-1 rounded-full ${
        pct >= 75 ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-400"
        : pct >= 50 ? "bg-amber-100 text-amber-700 dark:bg-amber-950/50 dark:text-amber-400"
        : "bg-red-100 text-red-700 dark:bg-red-950/50 dark:text-red-400"
      }`}>
        {session.score}/{session.total}
      </div>
    </div>
  );
}

export default function Dashboard() {
  const { data, loading, error, getOverallStats, getUEStats, progress } = useApp();

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500" />
    </div>
  );

  if (error) return (
    <div className="p-6">
      <div className="bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800 rounded-xl p-5 flex gap-3">
        <AlertCircle className="text-red-500 flex-shrink-0 mt-0.5" size={18} />
        <div>
          <div className="font-semibold text-red-700 dark:text-red-400">Erreur de chargement</div>
          <div className="text-sm text-red-600 dark:text-red-300 mt-1">{error}</div>
          <div className="text-xs text-red-500 mt-2">Vérifiez que public/data/ues.json existe.</div>
        </div>
      </div>
    </div>
  );

  const ues = data?.ues || [];
  const overall = getOverallStats();
  const recentSessions = progress.sessions.slice(0, 5);
  const wrongCount = progress.wrongIds.size;

  return (
    <div className="p-4 md:p-6 max-w-6xl mx-auto space-y-6 page-enter">
      {/* Header */}
      <div className="flex items-start justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Revision IPNET</h1>
          <p className="text-gray-500 dark:text-gray-400 text-sm mt-1">
            {ues.length} UEs · {data?.questions?.length || 0} questions disponibles
          </p>
        </div>
        <Link
          to="/quiz"
          className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2.5 rounded-lg text-sm font-semibold transition-colors"
        >
          <Play size={15} />
          Lancer un QCM
        </Link>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          icon={BookOpen}
          label="Questions totales"
          value={data?.questions?.length || 0}
          color="bg-blue-500"
        />
        <StatCard
          icon={Trophy}
          label="QCM complétés"
          value={overall.total}
          sub={overall.total > 0 ? `${overall.totalQuestions} réponses données` : undefined}
          color="bg-indigo-500"
        />
        <StatCard
          icon={Target}
          label="Score moyen"
          value={overall.avgScore > 0 ? `${Math.round(overall.avgScore)}%` : "—"}
          sub={overall.total > 0 ? `${overall.totalCorrect} correctes` : undefined}
          color="bg-emerald-500"
        />
        <StatCard
          icon={TrendingUp}
          label="À réviser"
          value={wrongCount}
          sub={wrongCount > 0 ? "questions incorrectes" : "Aucune erreur !"}
          color={wrongCount > 0 ? "bg-amber-500" : "bg-emerald-500"}
        />
      </div>

      {/* Quick actions */}
      {wrongCount > 0 && (
        <div className="bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800 rounded-xl p-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <AlertCircle className="text-amber-500 flex-shrink-0" size={18} />
            <div>
              <div className="text-sm font-semibold text-amber-800 dark:text-amber-200">
                {wrongCount} question{wrongCount > 1 ? "s" : ""} à retravailler
              </div>
              <div className="text-xs text-amber-600 dark:text-amber-300">
                Ces questions ont été répondues incorrectement dans vos dernières sessions.
              </div>
            </div>
          </div>
          <Link
            to="/revision"
            className="flex-shrink-0 text-sm font-semibold text-amber-700 dark:text-amber-300 hover:text-amber-900 dark:hover:text-amber-100 flex items-center gap-1"
          >
            Réviser <ChevronRight size={14} />
          </Link>
        </div>
      )}

      {/* UE grid */}
      <div>
        <h2 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Mes Unités d'Enseignement</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {ues.map((ue) => (
            <UECard key={ue.id} ue={ue} stats={getUEStats(ue.id)} />
          ))}
        </div>
      </div>

      {/* Recent sessions */}
      {recentSessions.length > 0 && (
        <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5">
          <h2 className="text-base font-semibold text-gray-900 dark:text-white mb-4">Sessions récentes</h2>
          <div>
            {recentSessions.map((s) => (
              <RecentSession key={s.id} session={s} />
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
