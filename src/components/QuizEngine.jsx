import React, { useState, useEffect, useCallback, useRef } from "react";
import { Flag, ChevronLeft, ChevronRight, CheckSquare, Clock, AlertCircle } from "lucide-react";
import { useApp } from "../context/AppContext";

const LETTERS = ["A", "B", "C", "D"];

function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function buildSeries(questions, nb) {
  const q = shuffle(questions).slice(0, nb);
  return q.map((src) => {
    const correctIdx = src.bonne_reponse ?? 0;
    const order = shuffle([0, 1, 2, 3]);
    return { src, opts: order.map((k) => src.options[k] || ""), correct: order.indexOf(correctIdx) };
  });
}

export default function QuizEngine({ config, onFinish }) {
  const { mode, timer, ueLabel, leconLabel } = config;
  const [series] = useState(() => buildSeries(config.questions, config.nbQ));
  const [current, setCurrent] = useState(0);
  const [answers, setAnswers] = useState(() => new Array(config.nbQ).fill(null));
  const [flagged, setFlagged] = useState(() => new Set());
  const [revealed, setRevealed] = useState(() => new Array(config.nbQ).fill(false));
  const [timeLeft, setTimeLeft] = useState(() => timer > 0 ? timer * 60 : null);
  const [showNav, setShowNav] = useState(false);
  const timerRef = useRef(null);

  const isExam = mode === "exam";
  const q = series[current];
  const answered = answers[current];
  const isRevealed = revealed[current];

  const finish = useCallback((ans = answers) => {
    clearInterval(timerRef.current);
    const details = series.map((it, i) => ({
      qid: it.src.id,
      correct: ans[i] === it.correct,
      chosen: ans[i],
      correctIdx: it.correct,
      question: it.src,
      opts: it.opts,
    }));
    onFinish({ details, mode, ueLabel, leconLabel, timer, nbQ: series.length });
  }, [series, mode, ueLabel, leconLabel, timer, onFinish, answers]);

  // Timer
  useEffect(() => {
    if (timeLeft === null) return;
    timerRef.current = setInterval(() => {
      setTimeLeft((t) => {
        if (t <= 1) {
          clearInterval(timerRef.current);
          finish();
          return 0;
        }
        return t - 1;
      });
    }, 1000);
    return () => clearInterval(timerRef.current);
  }, []);

  // Keyboard
  useEffect(() => {
    const handler = (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const k = "ABCD".indexOf(e.key.toUpperCase());
      if (k >= 0) { handleAnswer(k); return; }
      const n = parseInt(e.key);
      if (n >= 1 && n <= 4) { handleAnswer(n - 1); return; }
      if (e.key === "ArrowRight" || e.key === "Enter") {
        if ((!isExam && isRevealed) || (isExam && answered !== null)) goNext();
      }
      if (e.key === "ArrowLeft" && isExam) goPrev();
      if (e.key === "f" || e.key === "F") toggleFlag();
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  });

  const handleAnswer = (k) => {
    if (isExam) {
      setAnswers((a) => { const n = [...a]; n[current] = k; return n; });
    } else if (!isRevealed) {
      setAnswers((a) => { const n = [...a]; n[current] = k; return n; });
      setRevealed((r) => { const n = [...r]; n[current] = true; return n; });
    }
  };

  const goNext = () => {
    if (current < series.length - 1) setCurrent((c) => c + 1);
    else finish();
  };
  const goPrev = () => { if (current > 0) setCurrent((c) => c - 1); };
  const toggleFlag = () => setFlagged((f) => { const s = new Set(f); s.has(current) ? s.delete(current) : s.add(current); return s; });

  const canGoNext = isExam ? answered !== null : isRevealed;
  const isLast = current === series.length - 1;
  const answeredCount = answers.filter((a) => a !== null).length;

  const fmtTime = (s) => {
    const m = Math.floor(s / 60), sec = s % 60;
    return `${m}:${String(sec).padStart(2, "0")}`;
  };

  const timePct = timeLeft !== null ? (timeLeft / (timer * 60)) * 100 : null;
  const timeIsLow = timeLeft !== null && timeLeft < 60;

  const optClass = (k) => {
    let base = "opt-btn w-full flex items-start gap-3 p-3.5 rounded-xl border text-left text-sm transition-all mb-2 font-medium";
    if (isExam) {
      if (answered === k) base += " selected border-blue-500 bg-blue-50 dark:bg-blue-950/40";
      else base += " border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900";
    } else {
      if (!isRevealed) {
        if (answered === k) base += " selected border-blue-500 bg-blue-50 dark:bg-blue-950/40";
        else base += " border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900";
      } else {
        if (k === q.correct) base += " correct border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40";
        else if (k === answered && k !== q.correct) base += " incorrect border-red-400 bg-red-50 dark:bg-red-950/40";
        else base += " border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-900 opacity-50";
      }
    }
    return base;
  };

  return (
    <div className="p-4 md:p-6 max-w-3xl mx-auto page-enter">
      {/* Header */}
      <div className="flex items-center justify-between mb-4 flex-wrap gap-2">
        <div className="text-sm text-gray-500 dark:text-gray-400">
          <span className="font-semibold text-gray-700 dark:text-gray-300">Question {current + 1}</span>
          <span> / {series.length}</span>
          {ueLabel && <span className="ml-2 text-xs">· {ueLabel}</span>}
        </div>
        <div className="flex items-center gap-3">
          {timeLeft !== null && (
            <div className={`flex items-center gap-1.5 text-sm font-mono font-semibold ${timeIsLow ? "text-red-500 animate-pulse" : "text-gray-600 dark:text-gray-300"}`}>
              <Clock size={14} />
              {fmtTime(timeLeft)}
            </div>
          )}
          <span className="text-sm text-gray-500">
            {answeredCount}/{series.length} répondues
          </span>
          <button
            onClick={() => setShowNav(!showNav)}
            className="text-xs text-blue-500 hover:text-blue-600 font-medium"
          >
            Navigation
          </button>
        </div>
      </div>

      {/* Progress bar */}
      <div className="h-1.5 bg-gray-200 dark:bg-gray-800 rounded-full mb-5 overflow-hidden">
        {timePct !== null ? (
          <div
            className={`h-full rounded-full transition-all ${timeIsLow ? "bg-red-500" : "bg-blue-500"}`}
            style={{ width: `${timePct}%` }}
          />
        ) : (
          <div
            className="h-full bg-blue-500 rounded-full transition-all"
            style={{ width: `${((current + 1) / series.length) * 100}%` }}
          />
        )}
      </div>

      {/* Nav panel */}
      {showNav && (
        <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-4 mb-5">
          <div className="text-xs font-semibold text-gray-500 mb-2">Navigation rapide</div>
          <div className="flex flex-wrap gap-1.5">
            {series.map((_, i) => {
              const ans = answers[i];
              const isCur = i === current;
              const isFlagged = flagged.has(i);
              let cls = "w-8 h-8 rounded-lg text-xs font-semibold transition-all border ";
              if (isCur) cls += "bg-blue-600 text-white border-blue-600";
              else if (isFlagged) cls += "bg-amber-100 text-amber-700 border-amber-300 dark:bg-amber-900/30 dark:text-amber-400 dark:border-amber-600";
              else if (ans !== null) cls += "bg-emerald-100 text-emerald-700 border-emerald-300 dark:bg-emerald-900/30 dark:text-emerald-400 dark:border-emerald-600";
              else cls += "bg-gray-100 text-gray-500 border-gray-200 dark:bg-gray-800 dark:text-gray-400 dark:border-gray-700";
              return (
                <button key={i} className={cls} onClick={() => { setCurrent(i); setShowNav(false); }}>
                  {i + 1}
                </button>
              );
            })}
          </div>
          <div className="flex gap-4 mt-2 text-xs text-gray-400">
            <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-blue-500 inline-block" /> Actuelle</span>
            <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-emerald-400 inline-block" /> Répondue</span>
            <span className="flex items-center gap-1"><span className="w-3 h-3 rounded bg-amber-400 inline-block" /> Marquée</span>
          </div>
        </div>
      )}

      {/* Question card */}
      <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-5 mb-4">
        {/* Meta */}
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            {q.src.theme && (
              <span className="text-xs bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 px-2 py-0.5 rounded-full border border-blue-100 dark:border-blue-900">
                {q.src.theme}
              </span>
            )}
            <span className={`text-xs px-2 py-0.5 rounded-full border ${
              q.src.difficulte === "Facile" ? "bg-emerald-50 text-emerald-600 border-emerald-100 dark:bg-emerald-950/30 dark:text-emerald-400 dark:border-emerald-900"
              : q.src.difficulte === "Avancé" ? "bg-red-50 text-red-600 border-red-100 dark:bg-red-950/30 dark:text-red-400 dark:border-red-900"
              : "bg-amber-50 text-amber-600 border-amber-100 dark:bg-amber-950/30 dark:text-amber-400 dark:border-amber-900"
            }`}>
              {q.src.difficulte}
            </span>
          </div>
          <button
            onClick={toggleFlag}
            className={`p-1.5 rounded-lg transition-colors ${flagged.has(current) ? "text-amber-500 bg-amber-50 dark:bg-amber-950/30" : "text-gray-400 hover:text-amber-500"}`}
            title="Marquer pour révision (F)"
          >
            <Flag size={15} />
          </button>
        </div>

        <p className="text-base font-semibold text-gray-900 dark:text-white mb-5 leading-relaxed">
          {q.src.question}
        </p>

        {/* Options */}
        <div>
          {q.opts.map((opt, k) => (
            <button
              key={k}
              className={optClass(k)}
              onClick={() => handleAnswer(k)}
              disabled={!isExam && isRevealed}
            >
              <span className={`flex-shrink-0 w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold border ${
                (answered === k && !isRevealed) || (isExam && answered === k)
                  ? "bg-blue-500 text-white border-blue-500"
                  : isRevealed && k === q.correct
                  ? "bg-emerald-500 text-white border-emerald-500"
                  : isRevealed && k === answered && k !== q.correct
                  ? "bg-red-400 text-white border-red-400"
                  : "bg-gray-100 dark:bg-gray-800 text-gray-500 dark:text-gray-400 border-gray-200 dark:border-gray-700"
              }`}>
                {LETTERS[k]}
              </span>
              <span className="flex-1 text-gray-800 dark:text-gray-200">{opt}</span>
            </button>
          ))}
        </div>

        {/* Explanation (practice mode) */}
        {!isExam && isRevealed && q.src.explication && (
          <div className={`mt-3 p-4 rounded-xl border-l-4 text-sm ${
            answered === q.correct
              ? "bg-emerald-50 dark:bg-emerald-950/20 border-emerald-500 text-emerald-800 dark:text-emerald-200"
              : "bg-red-50 dark:bg-red-950/20 border-red-400 text-red-800 dark:text-red-200"
          }`}>
            <div className="font-semibold mb-1">
              {answered === q.correct ? "✓ Bonne réponse !" : `✗ Réponse correcte : ${LETTERS[q.correct]}`}
            </div>
            <div className="leading-relaxed">{q.src.explication}</div>
          </div>
        )}
      </div>

      {/* Controls */}
      <div className="flex items-center justify-between gap-3">
        <button
          onClick={goPrev}
          disabled={current === 0}
          className="flex items-center gap-1.5 px-4 py-2.5 rounded-lg border border-gray-200 dark:border-gray-700 text-sm font-medium text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 disabled:opacity-30 disabled:cursor-not-allowed transition-all"
        >
          <ChevronLeft size={15} />
          Précédente
        </button>

        {isExam && isLast && answeredCount < series.length && (
          <div className="flex items-center gap-1.5 text-xs text-amber-600 dark:text-amber-400">
            <AlertCircle size={13} />
            {series.length - answeredCount} non répondues
          </div>
        )}

        <button
          onClick={isLast ? () => finish() : goNext}
          disabled={!canGoNext}
          className="flex items-center gap-1.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-40 disabled:cursor-not-allowed text-white px-5 py-2.5 rounded-lg text-sm font-semibold transition-all"
        >
          {isLast ? (
            <>
              <CheckSquare size={15} />
              Terminer
            </>
          ) : (
            <>
              Suivante
              <ChevronRight size={15} />
            </>
          )}
        </button>
      </div>

      <p className="text-center text-xs text-gray-400 mt-4">
        Clavier : A–D · Entrée/→ suivant{isExam ? " · ← précédente" : ""} · F marquer
      </p>
    </div>
  );
}
