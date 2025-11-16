import { useEffect, useState } from "react";
import { getUserPreferences } from "../api/mockApi";
import { generateQuiz } from "../api/backendAPI";
import { useLocalState } from "../hooks/useLocalState";

export default function QuizPage() {
  const [quiz, setQuiz] = useState("");
  const [prefs, setPrefs] = useLocalState("prefs_user_1", {});

  useEffect(() => {
    getUserPreferences(1).then(setPrefs);
  }, []);

  const handleGenerate = async () => {
    const data = await generateQuiz(35368);
    setQuiz(data);
  };

  return (
    <div style={{ fontSize: prefs.fontSize }}>
      <button onClick={handleGenerate}>Generate Soal</button>
      <pre>{quiz}</pre>
    </div>
  );
}
