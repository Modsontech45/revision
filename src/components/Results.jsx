import React, { useState, useEffect } from "react";
import { CheckCircle, XCircle, Trophy, RotateCcw, Home, ChevronDown, ChevronUp } from "lucide-react";
import { Link } from "react-router-dom";
import { useApp } from "../context/AppContext";
import {
  PieChart, Pie, Cell, Tooltip, ResponsiveContainer,
  BarChart, Bar, XAxis, YAxis, CartesianGrid
} from "recharts";

function QuestionReview({ item, idx }) {
  const [open, setOpen] = useState(false);
  const LETTERS = ["A", "B", "C", "D"];
  const { correct, chosen, correctIdx, question, opts } = item;

  return (
    <div className={`border rounded-xl mb-3 overflow-hidden ${
      correct
        ? "border-emerald-200 dark:border-emerald-900"
        : "border-red-200 dark:border-red-900"
    }`}>
      <button
        className="w-full flex items-start gap-3 p-4 text-left hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors"
        onClick={() => setOpen(!open)}
      >
        {correct
          ? <CheckCircle size={18} className="text-emerald-500 flex-shrink-0 mt-0.5" />
          : <XCircle size={18} className="text-red-400 flex-shrink-0 mt-0.5" />
        }
        <div className="flex-1">
          <div className="text-sm font-medium text-gray-800 dark:text-gray-200 leading-snug">
            {idx + 1}. {question.question}
          </div>
          {!correct && (
            <div className="text-xs text-red-500 mt-0.5">
              Votre réponse : {chosen !== null ? LETTERS[chosen] : "Sans réponse"} · Correcte : {LETTERS[correctIdx]}
            </div>
          )}
        </div>
        {open ? <ChevronUp size={16} className="text-gray-400 flex-shrink-0 mt-0.5" /> : <ChevronDown size={16} className="text-gray-400 flex-shrink-0 mt-0.5" />}
      </button>

      {open && (
        <div className="px-4 pb-4 space-y-2">
          {opts.map((opt, k) => (
            <div
              key={k}
              className={`flex items-start gap-2.5 p-2.5 rounded-lg text-sm ${
                k === correctIdx
                  ? "bg-emerald-50 dark:bg-emerald-950/30 text-emerald-800 dark:text-emerald-200"
                  : k === chosen && k !== correctIdx
                  ? "bg-red-50 dark:bg-red-950/30 text-red-700 dark:text-red-300"
                  : "text-gray-600 dark:text-gray-400"
              }`}
            >
              <span className={`flex-shrink-0 w-6 h-6 rounded-md flex items-center justify-center text-xs font-bold ${
                k === correctIdx
                  ? "bg-emerald-500 text-white"
                  : k === chosen && k !== correctIdx
                  ? "bg-red-400 text-white"
                  : "bg-gray-200 dark:bg-gray-700 text-gray-500"
              }`}>
                {LETTERS[k]}
              </span>
              <span>{opt}</span>
            </div>
          ))}
          {question.explication && (
            <div className="mt-2 p-3 bg-blue-50 dark:bg-blue-950/20 rounded-lg text-xs text-blue-800 dark:text-blue-200 leading-relaxed border border-blue-100 dark:border-blue-900">
              <span className="font-semibold">Explication : </span>{question.explication}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function Results({ result, onRestart, onRetryWrong }) {
  const { saveSession } = useApp();
  const { details, mode, ueLabel, leconLabel, startTime } = result;

  const correct = details.filter((d) => d.correct).length;
  const total = details.length;
  const pct = Math.round((correct / total) * 100);
  const duration = startTime ? Math.round((Date.now() - startTime) / 1000) : null;

  // Save session once
  useEffect(() => {
    saveSession({
      ue: ueLabel,
      lecon: leconLabel,
      mode,
      score: correct,
      total,
      duration,
      date: new Date().toISOString(),
      details: details.map((d) => ({ qid: d.question.id, correct: d.correct })),
    });
  }, []);

  const wrongItems = details.filter((d) => !d.correct);
  const [filter, setFilter] = useState("all");

  // Stats by difficulty
  const byDiff = {};
  details.forEach((d) => {
    const diff = d.question.difficulte || "?";
    if (!byDiff[diff]) byDiff[diff] = { name: diff, correct: 0, total: 0 };
    byDiff[diff].total++;
    if (d.correct) byDiff[diff].correct++;
  });
  const diffData = Object.values(byDiff).map((d) => ({ ...d, pct: Math.round((d.correct / d.total) * 100) }));

  const verdict =
    pct >= 85 ? { text: "Excellent ! Maîtrise confirmée.", color: "text-emerald-600 dark:text-emerald-400" }
    : pct >= 70 ? { text: "Très bien. Revoyez les points faibles.", color: "text-blue-600 dark:text-blue-400" }
    : pct >= 50 ? { text: "Pas mal. Continuez à réviser.", color: "text-amber-600 dark:text-amber-400" }
    : { text: "Reprenez les leçons et recommencez.", color: "text-red-500 dark:text-red-400" };

  const modeLabel = { practice: "Entraînement", exam: "Examen", revision: "Révision" }[mode] || mode;
  const displayItems = filter === "wrong" ? wrongItems : details;

  const fmtDuration = (s) => {
    if (!s) return null;
    const m = Math.floor(s / 60), sec = s % 60;
    return m > 0 ? `${m} min ${sec}s` : `${sec}s`;
  };

  return (
    <div className="p-4 md:p-6 max-w-3xl mx-auto space-y-6 page-enter">
      {/* Score card */}
      <div className={`rounded-xl p-6 text-center border ${
        pct >= 75 ? "bg-emerald-50 border-emerald-200 dark:bg-emerald-950/20 dark:border-emerald-900"
        : pct >= 50 ? "bg-amber-50 border-amber-200 dark:bg-amber-950/20 dark:border-amber-900"
        : "bg-red-50 border-red-200 dark:bg-red-950/20 dark:border-red-900"
      }`}>
        <div className="flex items-center justify-center gap-2 mb-2">
          <Trophy className={pct >= 75 ? "text-emerald-500" : pct >= 50 ? "text-amber-500" : "text-red-400"} size={24} />
          <span className="text-sm font-medium text-gray-500 dark:text-gray-400">{modeLabel}</span>
        </div>
        <div className={`text-6xl font-extrabold mb-1 ${pct >= 75 ? "text-emerald-600" : pct >= 50 ? "text-amber-600" : "text-red-500"}`}>
          {pct}%
        </div>
        <div className="text-gray-600 dark:text-gray-400 text-sm">
          {correct} bonne{correct > 1 ? "s" : ""} réponse{correct > 1 ? "s" : ""} sur {total}
          {duration && ` · ${fmtDuration(duration)}`}
        </div>
        <div className={`mt-2 font-semibold text-sm ${verdict.color}`}>{verdict.text}</div>
        <div className="text-xs text-gray-400 mt-1">{ueLabel} · {leconLabel}</div>
      </div>

      {/* Stats row */}
      <div className="grid grid-cols-3 gap-4">
        <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-4 text-center">
          <div className="text-2xl font-bold text-emerald-500">{correct}</div>
          <div className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">Correctes</div>
        </div>
        <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-4 text-center">
          <div className="text-2xl font-bold text-red-400">{total - correct}</div>
          <div className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">Incorrectes</div>
        </div>
        <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-4 text-center">
          <div className="text-2xl font-bold text-gray-700 dark:text-gray-300">{total}</div>
          <div className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">Total</div>
        </div>
      </div>

      {/* Difficulty breakdown */}
      {diffData.length > 0 && (
        <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5">
          <h2 className="text-sm font-semibold text-gray-700 dark:text-gray-300 mb-4">Score par difficulté</h2>
          <div className="space-y-3">
            {diffData.map((d) => (
              <div key={d.name} className="flex items-center gap-3">
                <span className="text-xs text-gray-500 dark:text-gray-400 w-24 flex-shrink-0">{d.name}</span>
                <div className="flex-1 h-2 bg-gray-100 dark:bg-gray-800 rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${d.pct}%`,
                      background: d.pct >= 75 ? "#10b981" : d.pct >= 50 ? "#f59e0b" : "#ef4444",
                    }}
                  />
                </div>
                <span className="text-xs font-semibold text-gray-600 dark:text-gray-300 w-14 text-right">
                  {d.correct}/{d.total} ({d.pct}%)
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Actions */}
      <div className="flex flex-wrap gap-3">
        <button
          onClick={onRestart}
          className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2.5 rounded-lg text-sm font-semibold transition-colors"
        >
          <RotateCcw size={14} />
          Nouveau QCM
        </button>
        {wrongItems.length > 0 && (
          <button
            onClick={onRetryWrong}
            className="flex items-center gap-2 border border-amber-300 dark:border-amber-700 text-amber-700 dark:text-amber-300 hover:bg-amber-50 dark:hover:bg-amber-950/30 px-4 py-2.5 rounded-lg text-sm font-semibold transition-colors"
          >
            <RotateCcw size={14} />
            Refaire mes {wrongItems.length} erreur{wrongItems.length > 1 ? "s" : ""}
          </button>
        )}
        <Link
          to="/"
          className="flex items-center gap-2 border border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 px-4 py-2.5 rounded-lg text-sm font-semibold transition-colors"
        >
          <Home size={14} />
          Tableau de bord
        </Link>
      </div>

      {/* Correction */}
      <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-base font-semibold text-gray-900 dark:text-white">Correction</h2>
          <div className="flex gap-2">
            <button
              onClick={() => setFilter("wrong")}
              className={`text-xs px-3 py-1 rounded-lg font-medium transition-all ${
                filter === "wrong" ? "bg-red-100 text-red-700 dark:bg-red-950/40 dark:text-red-400" : "text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800"
              }`}
            >
              Mes erreurs ({wrongItems.length})
            </button>
            <button
              onClick={() => setFilter("all")}
              className={`text-xs px-3 py-1 rounded-lg font-medium transition-all ${
                filter === "all" ? "bg-blue-100 text-blue-700 dark:bg-blue-950/40 dark:text-blue-400" : "text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800"
              }`}
            >
              Toutes ({total})
            </button>
          </div>
        </div>
        {displayItems.length === 0 ? (
          <div className="text-center py-8 text-emerald-500 font-medium">
            🎉 Aucune erreur sur cette sélection !
          </div>
        ) : (
          displayItems.map((item, i) => (
            <QuestionReview key={item.question.id + i} item={item} idx={i} />
          ))
        )}
      </div>
    </div>
  );
}
