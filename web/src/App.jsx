import { useEffect, useState } from "react";

const DICODING_BASE_URL =
  "https://learncheck-dicoding-mock-666748076441.europe-west1.run.app/api";
const BACKEND_BASE_URL = "http://localhost:3000/api";

function App() {
  // ambil user_id & tutorial_id dari query params
  const search = new URLSearchParams(window.location.search);
  const userId = search.get("user_id") || "1";
  const tutorialId = search.get("tutorial_id") || "35368";

  const [preferences, setPreferences] = useState(null);
  const [tutorialHtml, setTutorialHtml] = useState("");
  const [questions, setQuestions] = useState([]);
  const [selected, setSelected] = useState({}); // {index: [optionIndex]}
  const [feedback, setFeedback] = useState({});
  const [loading, setLoading] = useState(true);
  const [loadingQuiz, setLoadingQuiz] = useState(false);
  const [error, setError] = useState("");

  // 🔹 key untuk localStorage (per user + tutorial)
  const QUIZ_KEY = `learncheck_quiz_${userId}_${tutorialId}`;

  // 1. Ambil preferences + materi dari Dicoding
  useEffect(() => {
    const fetchPreferences = async () => {
      const res = await fetch(
        `${DICODING_BASE_URL}/users/${userId}/preferences/`
      );
      const json = await res.json();
      setPreferences(json.data.preference);
    };

    const fetchTutorial = async () => {
      const res = await fetch(
        `${DICODING_BASE_URL}/tutorials/${tutorialId}`
      );
      const json = await res.json();
      setTutorialHtml(json.data.content);
    };

    const loadQuizFromLocal = () => {
      const saved = localStorage.getItem(QUIZ_KEY);
      if (!saved) return;
      try {
        const parsed = JSON.parse(saved);
        setQuestions(parsed.questions || []);
        setSelected(parsed.selected || {});
        setFeedback(parsed.feedback || {});
      } catch (e) {
        console.error("Gagal parse quiz dari localStorage", e);
      }
    };

    Promise.all([fetchPreferences(), fetchTutorial()])
      .then(loadQuizFromLocal)
      .catch((err) => {
        console.error(err);
        setError("Gagal memuat data awal dari API Dicoding.");
      })
      .finally(() => setLoading(false));
  }, [userId, tutorialId, QUIZ_KEY]);

  // 2. Simpan state quiz ke localStorage setiap berubah
  useEffect(() => {
    if (!questions.length) return;
    const data = {
      questions,
      selected,
      feedback,
    };
    localStorage.setItem(QUIZ_KEY, JSON.stringify(data));
  }, [questions, selected, feedback, QUIZ_KEY]);

  // 3. Panggil backend untuk generate soal
  const fetchQuizFromBackend = async () => {
    try {
      setLoadingQuiz(true);
      setError("");
      setFeedback({});
      setSelected({});

      const res = await fetch(
        `${BACKEND_BASE_URL}/quiz/${tutorialId}`
      );
      if (!res.ok) {
        throw new Error("Gagal mengambil soal dari server.");
      }
      const json = await res.json();
      setQuestions(json.questions || []);
    } catch (err) {
      console.error(err);
      setError("Gagal mengambil soal dari server.");
    } finally {
      setLoadingQuiz(false);
    }
  };

  // 4. Ketika user memilih jawaban
  const handleSelectOption = (qIndex, optionIndex, type) => {
    setSelected((prev) => {
      const current = prev[qIndex] || [];

      // multiple_choice → hanya 1 jawaban
      if (type === "multiple_choice") {
        return {
          ...prev,
          [qIndex]: [optionIndex],
        };
      }

      // multiple_answer → toggle
      if (type === "multiple_answer") {
        let next;
        if (current.includes(optionIndex)) {
          next = current.filter((i) => i !== optionIndex);
        } else {
          next = [...current, optionIndex];
        }
        return {
          ...prev,
          [qIndex]: next,
        };
      }

      return prev;
    });
  };

  // 5. Cek jawaban per soal
  const handleCheckAnswer = (qIndex) => {
    const q = questions[qIndex];
    const userAns = selected[qIndex] || [];
    const correct = q.correctAnswers || [];

    // sort buat dibandingkan
    const sortArr = (arr) => [...arr].sort((a, b) => a - b);
    const isCorrect =
      JSON.stringify(sortArr(userAns)) ===
      JSON.stringify(sortArr(correct));

    setFeedback((prev) => ({
      ...prev,
      [qIndex]: {
        status: isCorrect ? "correct" : "wrong",
        message: isCorrect
          ? "Jawaban benar! 👍"
          : `Jawaban kurang tepat. ${q.explanation || ""}`,
      },
    }));
  };

  // 6. Reset & generate ulang soal
  const handleResetAll = () => {
    localStorage.removeItem(QUIZ_KEY);
    setQuestions([]);
    setSelected({});
    setFeedback({});
    fetchQuizFromBackend();
  };

  // Styling wrapper berdasarkan preferences
  const getWrapperStyle = () => {
    if (!preferences) return { padding: "1.5rem" };

    const { theme, fontSize, fontStyle, layoutWidth } = preferences;

    const bgColor = theme === "dark" ? "#020617" : "#f9fafb";
    const textColor = theme === "dark" ? "#e5e7eb" : "#111827";

    let size = "16px";
    if (fontSize === "small") size = "14px";
    if (fontSize === "large") size = "20px";

    const fontFamily =
      fontStyle === "default"
        ? 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif'
        : "serif";

    return {
      minHeight: "100vh",
      margin: 0,
      padding: "1.5rem",
      backgroundColor: bgColor,
      color: textColor,
      fontSize: size,
      fontFamily,
      display: "flex",
      justifyContent: "center",
    };
  };

  const contentContainerStyle = {
    width: "100%",
    maxWidth: preferences?.layoutWidth === "fullWidth" ? "100%" : "980px",
    backgroundColor:
      preferences?.theme === "dark" ? "rgba(15,23,42,0.95)" : "#ffffff",
    borderRadius: "12px",
    padding: "1.5rem",
    boxShadow:
      preferences?.theme === "dark"
        ? "0 10px 25px rgba(15,23,42,0.9)"
        : "0 10px 25px rgba(15,23,42,0.15)",
    border:
      preferences?.theme === "dark"
        ? "1px solid rgba(148,163,184,0.4)"
        : "1px solid rgba(148,163,184,0.3)",
    overflow: "hidden",
  };

  if (loading) {
    return (
      <div style={getWrapperStyle()}>
        <p>Sedang memuat data dari Dicoding Mock API...</p>
      </div>
    );
  }

  if (error && !questions.length) {
    return (
      <div style={getWrapperStyle()}>
        <div style={contentContainerStyle}>
          <p>{error}</p>
        </div>
      </div>
    );
  }

  return (
    <div style={getWrapperStyle()}>
      <div style={contentContainerStyle}>
        <h2 style={{ marginBottom: "0.5rem" }}>
          Formative Check – Tutorial {tutorialId}
        </h2>
        <p
          style={{
            fontSize: "0.85rem",
            opacity: 0.8,
            marginBottom: "1rem",
          }}
        >
          User ID: {userId} | Progress disimpan di LocalStorage
        </p>

        {/* Info preferensi user */}
        {preferences && (
          <div
            style={{
              marginBottom: "1.25rem",
              padding: "0.75rem 1rem",
              borderRadius: "999px",
              backgroundColor:
                preferences.theme === "dark"
                  ? "rgba(30,64,175,0.4)"
                  : "rgba(59,130,246,0.08)",
              border:
                preferences.theme === "dark"
                  ? "1px solid rgba(129,140,248,0.6)"
                  : "1px solid rgba(59,130,246,0.4)",
              fontSize: "0.85rem",
              display: "flex",
              gap: "0.75rem",
              flexWrap: "wrap",
            }}
          >
            <span>
              <strong>Theme:</strong> {preferences.theme}
            </span>
            <span>
              <strong>Font Size:</strong> {preferences.fontSize}
            </span>
            <span>
              <strong>Font Style:</strong> {preferences.fontStyle}
            </span>
            <span>
              <strong>Layout:</strong> {preferences.layoutWidth}
            </span>
          </div>
        )}

        {/* Tombol kontrol quiz */}
        <div
          style={{
            marginBottom: "1.25rem",
            display: "flex",
            gap: "0.75rem",
            flexWrap: "wrap",
          }}
        >
          <button
            onClick={fetchQuizFromBackend}
            disabled={loadingQuiz}
            style={{
              padding: "0.5rem 0.9rem",
              borderRadius: "999px",
              border: "none",
              cursor: "pointer",
              background:
                "linear-gradient(135deg, #4f46e5, #0ea5e9)",
              color: "white",
              fontSize: "0.9rem",
            }}
          >
            {loadingQuiz ? "Mengambil soal..." : "Generate / Ambil Soal"}
          </button>

          <button
            onClick={handleResetAll}
            style={{
              padding: "0.5rem 0.9rem",
              borderRadius: "999px",
              border:
                preferences?.theme === "dark"
                  ? "1px solid rgba(148,163,184,0.8)"
                  : "1px solid rgba(148,163,184,0.7)",
              backgroundColor: "transparent",
              color: "inherit",
              fontSize: "0.9rem",
              cursor: "pointer",
            }}
          >
            Reset & Ganti Semua Soal
          </button>
        </div>

        {/* Pesan error kalau soal gagal diambil */}
        {error && questions.length === 0 && (
          <p style={{ color: "#f97373", marginBottom: "1rem" }}>{error}</p>
        )}

        {/* Tampilkan Soal */}
        {questions.length > 0 && (
          <div style={{ marginBottom: "2rem" }}>
            {questions.map((q, qIndex) => (
              <div
                key={qIndex}
                style={{
                  marginBottom: "1rem",
                  padding: "1rem",
                  borderRadius: "0.75rem",
                  border:
                    preferences?.theme === "dark"
                      ? "1px solid rgba(75,85,99,0.9)"
                      : "1px solid rgba(209,213,219,0.9)",
                  backgroundColor:
                    preferences?.theme === "dark"
                      ? "rgba(15,23,42,0.9)"
                      : "#f9fafb",
                }}
              >
                <p style={{ marginBottom: "0.5rem" }}>
                  <strong>
                    Soal {qIndex + 1}{" "}
                    {q.type === "multiple_answer" && "(Multiple Answer)"}
                  </strong>
                </p>
                <p style={{ marginBottom: "0.5rem" }}>{q.question}</p>

                <div style={{ marginLeft: "0.5rem", marginBottom: "0.75rem" }}>
                  {q.options?.map((opt, i) => {
                    const isSelected =
                      (selected[qIndex] || []).includes(i);

                    const inputType =
                      q.type === "multiple_choice"
                        ? "radio"
                        : "checkbox";

                    return (
                      <label
                        key={i}
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: "0.4rem",
                          marginBottom: "0.25rem",
                          cursor: "pointer",
                        }}
                      >
                        <input
                          type={inputType}
                          name={`q-${qIndex}`}
                          checked={isSelected}
                          onChange={() =>
                            handleSelectOption(
                              qIndex,
                              i,
                              q.type
                            )
                          }
                        />
                        <span>{opt}</span>
                      </label>
                    );
                  })}
                </div>

                <button
                  onClick={() => handleCheckAnswer(qIndex)}
                  style={{
                    padding: "0.35rem 0.8rem",
                    borderRadius: "999px",
                    border: "none",
                    fontSize: "0.8rem",
                    cursor: "pointer",
                    backgroundColor: "#22c55e",
                    color: "white",
                  }}
                >
                  Cek Jawaban
                </button>

                {feedback[qIndex] && (
                  <p
                    style={{
                      marginTop: "0.5rem",
                      fontSize: "0.85rem",
                      color:
                        feedback[qIndex].status === "correct"
                          ? "#22c55e"
                          : "#f97373",
                    }}
                  >
                    {feedback[qIndex].message}
                  </p>
                )}
              </div>
            ))}
          </div>
        )}

        {/* Konten materi dari API tutorials */}
        <h3 style={{ marginBottom: "0.5rem" }}>Materi</h3>
        <div
          className="tutorial-content"
          style={{
            lineHeight: 1.7,
          }}
          dangerouslySetInnerHTML={{ __html: tutorialHtml }}
        />
      </div>
    </div>
  );
}

export default App;
