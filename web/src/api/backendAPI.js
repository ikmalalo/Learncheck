export const generateQuiz = async (tutorialId) => {
  const res = await fetch(`${import.meta.env.VITE_BACKEND_URL}/api/quiz/generate`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ tutorialId }),
  });

  const data = await res.json();
  return data.data;
};
