import React, { useState, useMemo } from "react";
import { Search, Download, Upload, Plus, Trash2, Edit, Star, StarOff, Filter } from "lucide-react";
import { useApp } from "../context/AppContext";

function QuestionRow({ q, isFav, onToggleFav, onEdit, onDelete, isWrong }) {
  const [expanded, setExpanded] = useState(false);
  const LETTERS = ["A", "B", "C", "D"];

  return (
    <div className={`border rounded-xl mb-2 overflow-hidden ${
      isWrong ? "border-amber-200 dark:border-amber-800" : "border-gray-200 dark:border-gray-700"
    }`}>
      <div
        className="flex items-start gap-3 p-3.5 cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-800/50"
        onClick={() => setExpanded(!expanded)}
      >
        <div className="flex-1 min-w-0">
          <div className="text-sm font-medium text-gray-800 dark:text-gray-200 leading-snug truncate">{q.question}</div>
          <div className="flex items-center gap-2 mt-1 flex-wrap">
            <span className="text-xs text-gray-400">{q.ue}</span>
            <span className="text-gray-200 dark:text-gray-700 text-xs">·</span>
            <span className="text-xs text-gray-400 truncate max-w-[180px]">{q.lecon}</span>
            <span className={`text-xs px-1.5 py-0.5 rounded-full border ${
              q.difficulte === "Facile" ? "bg-emerald-50 text-emerald-600 border-emerald-100 dark:bg-emerald-950/20 dark:text-emerald-400 dark:border-emerald-900"
              : q.difficulte === "Avancé" ? "bg-red-50 text-red-600 border-red-100 dark:bg-red-950/20 dark:text-red-400 dark:border-red-900"
              : "bg-amber-50 text-amber-600 border-amber-100 dark:bg-amber-950/20 dark:text-amber-400 dark:border-amber-900"
            }`}>{q.difficulte}</span>
            {isWrong && <span className="text-xs bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400 px-1.5 py-0.5 rounded-full">À réviser</span>}
          </div>
        </div>
        <div className="flex items-center gap-1 flex-shrink-0">
          <button
            onClick={(e) => { e.stopPropagation(); onToggleFav(q.id); }}
            className={`p-1.5 rounded-lg transition-colors ${isFav ? "text-amber-500" : "text-gray-300 hover:text-amber-400"}`}
          >
            {isFav ? <Star size={14} fill="currentColor" /> : <Star size={14} />}
          </button>
          <button
            onClick={(e) => { e.stopPropagation(); onDelete(q.id); }}
            className="p-1.5 rounded-lg text-gray-300 hover:text-red-400 transition-colors"
          >
            <Trash2 size={14} />
          </button>
        </div>
      </div>

      {expanded && (
        <div className="px-4 pb-4 border-t border-gray-100 dark:border-gray-700">
          <div className="pt-3 space-y-1.5">
            {q.options.map((opt, k) => (
              <div
                key={k}
                className={`flex items-center gap-2 text-sm p-2 rounded-lg ${
                  k === 0 ? "bg-emerald-50 dark:bg-emerald-950/20 text-emerald-700 dark:text-emerald-300" : "text-gray-600 dark:text-gray-400"
                }`}
              >
                <span className={`w-5 h-5 rounded flex items-center justify-center text-xs font-bold flex-shrink-0 ${
                  k === 0 ? "bg-emerald-500 text-white" : "bg-gray-100 dark:bg-gray-800 text-gray-500"
                }`}>{LETTERS[k]}</span>
                {opt}
              </div>
            ))}
          </div>
          {q.explication && (
            <div className="mt-3 p-3 bg-blue-50 dark:bg-blue-950/20 rounded-lg text-xs text-blue-700 dark:text-blue-300 leading-relaxed border border-blue-100 dark:border-blue-900">
              <span className="font-semibold">Explication : </span>{q.explication}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function AddQuestionModal({ ues, onSave, onClose }) {
  const [form, setForm] = useState({
    ue: ues[0]?.id || "",
    lecon: "",
    question: "",
    options: ["", "", "", ""],
    explication: "",
    difficulte: "Intermédiaire",
  });

  const set = (k, v) => setForm((f) => ({ ...f, [k]: v }));
  const setOpt = (i, v) => setForm((f) => { const o = [...f.options]; o[i] = v; return { ...f, options: o }; });

  const handleSave = () => {
    if (!form.question.trim() || form.options.some((o) => !o.trim())) return;
    onSave({
      id: "manual-" + Date.now(),
      ...form,
      lecon_id: form.lecon.replace(/\s+/g, "_").toLowerCase(),
      bonne_reponse: 0,
      theme: "",
      source: "Manuel",
      type: "QCM",
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" onClick={onClose}>
      <div
        className="bg-white dark:bg-gray-900 rounded-2xl p-6 w-full max-w-lg max-h-[90vh] overflow-y-auto shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className="text-lg font-bold text-gray-900 dark:text-white mb-5">Nouvelle question</h2>

        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-gray-500 mb-1 block">UE</label>
              <select
                value={form.ue}
                onChange={(e) => set("ue", e.target.value)}
                className="w-full border border-gray-200 dark:border-gray-700 rounded-lg px-3 py-2 text-sm bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100"
              >
                {ues.map((u) => <option key={u.id} value={u.id}>{u.code}</option>)}
              </select>
            </div>
            <div>
              <label className="text-xs font-semibold text-gray-500 mb-1 block">Difficulté</label>
              <select
                value={form.difficulte}
                onChange={(e) => set("difficulte", e.target.value)}
                className="w-full border border-gray-200 dark:border-gray-700 rounded-lg px-3 py-2 text-sm bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100"
              >
                <option>Facile</option>
                <option>Intermédiaire</option>
                <option>Avancé</option>
              </select>
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-gray-500 mb-1 block">Leçon</label>
            <input
              value={form.lecon}
              onChange={(e) => set("lecon", e.target.value)}
              placeholder="Nom de la leçon"
              className="w-full border border-gray-200 dark:border-gray-700 rounded-lg px-3 py-2 text-sm bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-gray-500 mb-1 block">Question</label>
            <textarea
              rows={3}
              value={form.question}
              onChange={(e) => set("question", e.target.value)}
              placeholder="Énoncé de la question..."
              className="w-full border border-gray-200 dark:border-gray-700 rounded-lg px-3 py-2 text-sm bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 resize-none"
            />
          </div>

          <div>
            <label className="text-xs font-semibold text-gray-500 mb-1 block">Options (A = bonne réponse)</label>
            {form.options.map((opt, i) => (
              <div key={i} className="flex items-center gap-2 mb-1.5">
                <span className={`w-6 h-6 rounded flex items-center justify-center text-xs font-bold flex-shrink-0 ${
                  i === 0 ? "bg-emerald-500 text-white" : "bg-gray-100 dark:bg-gray-700 text-gray-500"
                }`}>
                  {"ABCD"[i]}
                </span>
                <input
                  value={opt}
                  onChange={(e) => setOpt(i, e.target.value)}
                  placeholder={`Option ${["ABCD"][0][i] || i + 1}${i === 0 ? " (correcte)" : ""}`}
                  className="flex-1 border border-gray-200 dark:border-gray-700 rounded-lg px-3 py-1.5 text-sm bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100"
                />
              </div>
            ))}
          </div>

          <div>
            <label className="text-xs font-semibold text-gray-500 mb-1 block">Explication</label>
            <textarea
              rows={2}
              value={form.explication}
              onChange={(e) => set("explication", e.target.value)}
              placeholder="Explication de la bonne réponse..."
              className="w-full border border-gray-200 dark:border-gray-700 rounded-lg px-3 py-2 text-sm bg-white dark:bg-gray-800 text-gray-900 dark:text-gray-100 resize-none"
            />
          </div>
        </div>

        <div className="flex gap-3 mt-5">
          <button
            onClick={handleSave}
            disabled={!form.question.trim() || form.options.some((o) => !o.trim())}
            className="flex-1 bg-blue-600 hover:bg-blue-700 disabled:opacity-40 text-white py-2.5 rounded-lg text-sm font-semibold transition-colors"
          >
            Enregistrer
          </button>
          <button onClick={onClose} className="px-4 py-2.5 border border-gray-200 dark:border-gray-700 rounded-lg text-sm text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors">
            Annuler
          </button>
        </div>
      </div>
    </div>
  );
}

export default function Admin() {
  const { data, loading, toggleFavorite, progress } = useApp();
  const [localQuestions, setLocalQuestions] = useState(() => {
    try { return JSON.parse(localStorage.getItem("mylearning_custom_q") || "[]"); }
    catch { return []; }
  });
  const [search, setSearch] = useState("");
  const [filterUE, setFilterUE] = useState("all");
  const [filterDiff, setFilterDiff] = useState("all");
  const [filterFav, setFilterFav] = useState(false);
  const [showAdd, setShowAdd] = useState(false);
  const [page, setPage] = useState(1);
  const PER_PAGE = 50;

  if (loading) return <div className="flex items-center justify-center h-64"><div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500" /></div>;

  const ues = data?.ues || [];
  const allQ = [...(data?.questions || []), ...localQuestions];

  const filtered = useMemo(() => {
    let q = allQ;
    if (filterUE !== "all") q = q.filter((x) => x.ue === filterUE);
    if (filterDiff !== "all") q = q.filter((x) => x.difficulte === filterDiff);
    if (filterFav) q = q.filter((x) => progress.favorites.has(x.id));
    if (search.trim()) {
      const s = search.toLowerCase();
      q = q.filter((x) => x.question.toLowerCase().includes(s) || x.lecon?.toLowerCase().includes(s));
    }
    return q;
  }, [allQ, filterUE, filterDiff, filterFav, search, progress.favorites]);

  const pageCount = Math.ceil(filtered.length / PER_PAGE);
  const pageItems = filtered.slice((page - 1) * PER_PAGE, page * PER_PAGE);

  const handleDelete = (id) => {
    if (!confirm("Supprimer cette question ?")) return;
    const updated = localQuestions.filter((q) => q.id !== id);
    setLocalQuestions(updated);
    localStorage.setItem("mylearning_custom_q", JSON.stringify(updated));
  };

  const handleAdd = (q) => {
    const updated = [q, ...localQuestions];
    setLocalQuestions(updated);
    localStorage.setItem("mylearning_custom_q", JSON.stringify(updated));
  };

  const handleExport = () => {
    const blob = new Blob([JSON.stringify({ questions: filtered }, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a"); a.href = url; a.download = "qcm_export.json"; a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="p-4 md:p-6 max-w-5xl mx-auto space-y-5 page-enter">
      <div className="flex items-center justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Gestion QCM</h1>
          <p className="text-gray-500 dark:text-gray-400 text-sm mt-1">
            {allQ.length} questions · {filtered.length} affichées
          </p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={handleExport}
            className="flex items-center gap-1.5 px-3 py-2 border border-gray-200 dark:border-gray-700 rounded-lg text-sm text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
          >
            <Download size={14} />
            Exporter
          </button>
          <button
            onClick={() => setShowAdd(true)}
            className="flex items-center gap-1.5 px-3 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-medium transition-colors"
          >
            <Plus size={14} />
            Ajouter
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-4">
        <div className="flex flex-wrap gap-3 items-center">
          <div className="flex items-center gap-2 flex-1 min-w-48 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg px-3 py-2">
            <Search size={14} className="text-gray-400" />
            <input
              value={search}
              onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              placeholder="Rechercher..."
              className="flex-1 bg-transparent text-sm text-gray-800 dark:text-gray-200 outline-none placeholder-gray-400"
            />
          </div>
          <select
            value={filterUE}
            onChange={(e) => { setFilterUE(e.target.value); setPage(1); }}
            className="border border-gray-200 dark:border-gray-700 rounded-lg px-3 py-2 text-sm bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300"
          >
            <option value="all">Toutes les UEs</option>
            {ues.map((u) => <option key={u.id} value={u.id}>{u.code}</option>)}
          </select>
          <select
            value={filterDiff}
            onChange={(e) => { setFilterDiff(e.target.value); setPage(1); }}
            className="border border-gray-200 dark:border-gray-700 rounded-lg px-3 py-2 text-sm bg-white dark:bg-gray-800 text-gray-700 dark:text-gray-300"
          >
            <option value="all">Toutes difficultés</option>
            <option value="Facile">Facile</option>
            <option value="Intermédiaire">Intermédiaire</option>
            <option value="Avancé">Avancé</option>
          </select>
          <button
            onClick={() => setFilterFav(!filterFav)}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm border transition-all ${
              filterFav ? "bg-amber-50 border-amber-300 text-amber-700 dark:bg-amber-950/30 dark:border-amber-700 dark:text-amber-300" : "border-gray-200 dark:border-gray-700 text-gray-500"
            }`}
          >
            <Star size={13} className={filterFav ? "fill-amber-500 text-amber-500" : ""} />
            Favoris
          </button>
        </div>
      </div>

      {/* Questions list */}
      <div>
        {pageItems.length === 0 ? (
          <div className="text-center py-16 text-gray-400">Aucune question trouvée.</div>
        ) : (
          pageItems.map((q) => (
            <QuestionRow
              key={q.id}
              q={q}
              isFav={progress.favorites.has(q.id)}
              isWrong={progress.wrongIds.has(q.id)}
              onToggleFav={toggleFavorite}
              onDelete={handleDelete}
            />
          ))
        )}
      </div>

      {/* Pagination */}
      {pageCount > 1 && (
        <div className="flex items-center justify-center gap-2">
          <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1}
            className="px-3 py-1.5 rounded-lg border border-gray-200 dark:border-gray-700 text-sm disabled:opacity-30 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors">
            ←
          </button>
          <span className="text-sm text-gray-500">Page {page} / {pageCount}</span>
          <button onClick={() => setPage((p) => Math.min(pageCount, p + 1))} disabled={page === pageCount}
            className="px-3 py-1.5 rounded-lg border border-gray-200 dark:border-gray-700 text-sm disabled:opacity-30 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors">
            →
          </button>
        </div>
      )}

      {showAdd && <AddQuestionModal ues={ues} onSave={handleAdd} onClose={() => setShowAdd(false)} />}
    </div>
  );
}
