import React, { useState } from "react";
import { BookOpen, Play, AlertCircle } from "lucide-react";
import { useApp } from "../context/AppContext";
import { useNavigate } from "react-router-dom";

export default function RevisionPage() {
  const { data, loading, progress } = useApp();
  const navigate = useNavigate();

  if (loading) return <div className="flex items-center justify-center h-64"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500" /></div>;

  const wrongIds = progress.wrongIds;
  const allQ = data?.questions || [];
  const wrongQuestions = allQ.filter((q) => wrongIds.has(q.id));

  // Group by UE
  const byUE = {};
  wrongQuestions.forEach((q) => {
    if (!byUE[q.ue]) byUE[q.ue] = [];
    byUE[q.ue].push(q);
  });

  if (wrongQuestions.length === 0) {
    return (
      <div className="p-4 md:p-6 max-w-2xl mx-auto page-enter">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">Révision des erreurs</h1>
        <div className="mt-8 bg-emerald-50 dark:bg-emerald-950/20 border border-emerald-200 dark:border-emerald-900 rounded-xl p-8 text-center">
          <div className="text-4xl mb-3">🎉</div>
          <div className="font-semibold text-emerald-700 dark:text-emerald-300">Aucune erreur à réviser !</div>
          <div className="text-sm text-emerald-600 dark:text-emerald-400 mt-1">
            Complétez d'abord quelques QCM pour alimenter votre liste de révision.
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-4 md:p-6 max-w-3xl mx-auto space-y-5 page-enter">
      <div className="flex items-start justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Révision des erreurs</h1>
          <p className="text-gray-500 dark:text-gray-400 text-sm mt-1">
            {wrongQuestions.length} question{wrongQuestions.length > 1 ? "s" : ""} à retravailler
          </p>
        </div>
        <button
          onClick={() => navigate(`/quiz?mode=revision`)}
          className="flex items-center gap-2 bg-amber-500 hover:bg-amber-600 text-white px-4 py-2.5 rounded-lg text-sm font-semibold transition-colors"
        >
          <Play size={14} />
          Réviser tout ({wrongQuestions.length})
        </button>
      </div>

      {/* By UE */}
      {Object.entries(byUE).map(([ueId, qs]) => {
        const ue = data?.ues?.find((u) => u.id === ueId);
        return (
          <div key={ueId} className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl overflow-hidden">
            <div
              className="flex items-center justify-between p-4 border-b border-gray-100 dark:border-gray-800"
              style={{ borderLeft: `4px solid ${ue?.couleur || "#6366f1"}` }}
            >
              <div className="flex items-center gap-2">
                <span className="font-semibold text-sm text-gray-900 dark:text-white">{ue?.code || ueId}</span>
                <span className="text-xs text-gray-400">{qs.length} questions</span>
              </div>
              <button
                onClick={() => navigate(`/quiz?ue=${ueId}&mode=revision`)}
                className="flex items-center gap-1.5 text-xs font-medium text-blue-500 hover:text-blue-700 transition-colors"
              >
                <Play size={12} />
                Réviser cette UE
              </button>
            </div>
            <div className="divide-y divide-gray-100 dark:divide-gray-800">
              {qs.slice(0, 5).map((q) => (
                <div key={q.id} className="flex items-start gap-3 p-4">
                  <AlertCircle size={15} className="text-amber-500 flex-shrink-0 mt-0.5" />
                  <div>
                    <div className="text-sm text-gray-800 dark:text-gray-200">{q.question}</div>
                    <div className="text-xs text-gray-400 mt-0.5">{q.lecon}</div>
                  </div>
                </div>
              ))}
              {qs.length > 5 && (
                <div className="px-4 py-2 text-xs text-gray-400 italic">
                  + {qs.length - 5} autres questions...
                </div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
