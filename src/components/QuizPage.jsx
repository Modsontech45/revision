import React, { useState, useRef } from "react";
import QuizSetup from "./QuizSetup";
import QuizEngine from "./QuizEngine";
import Results from "./Results";

export default function QuizPage() {
  const [phase, setPhase] = useState("setup"); // setup | quiz | results
  const [config, setConfig] = useState(null);
  const [result, setResult] = useState(null);
  const startTimeRef = useRef(null);

  const handleStart = (cfg) => {
    startTimeRef.current = Date.now();
    setConfig(cfg);
    setPhase("quiz");
  };

  const handleFinish = (res) => {
    setResult({ ...res, startTime: startTimeRef.current });
    setPhase("results");
  };

  const handleRestart = () => {
    setConfig(null);
    setResult(null);
    setPhase("setup");
  };

  const handleRetryWrong = () => {
    if (!result) return;
    const wrongItems = result.details.filter((d) => !d.correct);
    if (!wrongItems.length) return;
    const cfg = {
      ...config,
      questions: wrongItems.map((d) => d.question),
      nbQ: wrongItems.length,
      mode: "practice",
    };
    startTimeRef.current = Date.now();
    setConfig(cfg);
    setResult(null);
    setPhase("quiz");
  };

  if (phase === "setup") return <QuizSetup onStart={handleStart} />;
  if (phase === "quiz") return <QuizEngine config={config} onFinish={handleFinish} />;
  if (phase === "results") return (
    <Results
      result={result}
      onRestart={handleRestart}
      onRetryWrong={handleRetryWrong}
    />
  );
  return null;
}
