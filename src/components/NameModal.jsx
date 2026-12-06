import React, { useState } from "react";
import { GraduationCap, LogIn } from "lucide-react";
import { useApp } from "../context/AppContext";

export default function NameModal() {
  const { userName, setUserName, userDataLoading } = useApp();
  const [input, setInput] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  if (userName) return null;
  if (userDataLoading) return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm">
      <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-2xl p-10 flex flex-col items-center gap-4 border border-gray-200 dark:border-gray-700">
        <div className="w-10 h-10 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
        <div className="text-gray-600 dark:text-gray-300 font-medium text-sm">Chargement de vos données...</div>
      </div>
    </div>
  );

  const handleSubmit = async (e) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || trimmed.length < 3) { setError("Au moins 3 caractères."); return; }
    if (!/^[a-zA-Z0-9_]+$/.test(trimmed)) { setError("Lettres, chiffres et _ uniquement. Pas d'espaces."); return; }
    setSubmitting(true);
    await setUserName(trimmed);
    setSubmitting(false);
  };

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm">
      <div className="bg-white dark:bg-gray-900 rounded-2xl shadow-2xl p-8 w-full max-w-md mx-4 border border-gray-200 dark:border-gray-700">
        <div className="text-center mb-6">
          <div className="w-16 h-16 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <GraduationCap size={32} className="text-white" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Bienvenue !</h1>
          <p className="text-gray-500 dark:text-gray-400 text-sm mt-2 leading-relaxed">
            Choisissez un <strong className="text-gray-700 dark:text-gray-200">nom d'utilisateur unique</strong> que vous retiendrez.
            Ce nom vous permettra de retrouver toutes vos activités depuis n'importe quel appareil.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <input
              type="text"
              value={input}
              onChange={(e) => { setInput(e.target.value); setError(""); }}
              placeholder="ex: Jean_Dupont, Ahmed123, Marie_L"
              maxLength={30}
              className="w-full px-4 py-3 rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 text-gray-900 dark:text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm"
              autoFocus
              spellCheck={false}
            />
            {error && <p className="text-red-500 text-xs mt-1.5">{error}</p>}
            <p className="text-xs text-gray-400 mt-1.5">
              Lettres, chiffres et _ uniquement. Mémorisez-le — c'est votre clé de connexion.
            </p>
          </div>
          <button
            type="submit"
            disabled={submitting}
            className="w-full bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white font-semibold py-3 rounded-xl transition-colors text-sm flex items-center justify-center gap-2"
          >
            {submitting
              ? <><div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> Connexion...</>
              : <><LogIn size={16} /> Commencer la révision</>
            }
          </button>
        </form>
      </div>
    </div>
  );
}
