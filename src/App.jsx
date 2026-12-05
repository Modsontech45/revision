import React from "react";
import { Routes, Route } from "react-router-dom";
import { AppProvider } from "./context/AppContext";
import Sidebar from "./components/Sidebar";
import Dashboard from "./components/Dashboard";
import UEPage from "./components/UEPage";
import QuizPage from "./components/QuizPage";
import RevisionPage from "./components/RevisionPage";
import Admin from "./components/Admin";
import Leaderboard from "./components/Leaderboard";
import NameModal from "./components/NameModal";

function Layout({ children }) {
  return (
    <div className="flex min-h-screen bg-gray-50 dark:bg-gray-950">
      <Sidebar />
      <main className="flex-1 overflow-y-auto min-h-screen pt-14 md:pt-0">
        {children}
      </main>
    </div>
  );
}

export default function App() {
  return (
    <AppProvider>
      <NameModal />
      <Layout>
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/ue/:ueId" element={<UEPage />} />
          <Route path="/quiz" element={<QuizPage />} />
          <Route path="/revision" element={<RevisionPage />} />
          <Route path="/admin" element={<Admin />} />
          <Route path="/leaderboard" element={<Leaderboard />} />
        </Routes>
      </Layout>
    </AppProvider>
  );
}
