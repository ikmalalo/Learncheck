import { getTutorialContent } from "../services/dicodingService.js";
import { generateQuestions } from "../services/geminiService.js";

export const generateQuiz = async (req, res) => {
  try {
    const tutorialId = req.params.tutorialId;

    // 1. Ambil materi HTML dari Dicoding Mock API
    const htmlContent = await getTutorialContent(tutorialId);

    // 2. Prompt ke Gemini: minta 3 soal formatif JSON
    const prompt = `
    Buatkan 3 soal formatif berdasarkan materi berikut.

    ATURAN PENTING (WAJIB DIIKUTI):
    1. Jawaban HARUS berupa JSON murni (tanpa markdown, tanpa \`\`\`json).
    2. Field "explanation" harus terdiri dari:
      - minimal 1 baris
      - maksimal 2 baris
      - disampaikan ringkas, tetapi tetap jelas.
    3. Jangan menambahkan teks lain selain JSON.

    FORMAT OUTPUT YANG HARUS DIIKUTI:

    [
      {
        "type": "multiple_choice",
        "question": "Teks soal...",
        "options": ["A", "B", "C", "D"],
        "correctAnswers": [1],
        "explanation": "Penjelasan 1–2 baris."
      },
      {
        "type": "multiple_answer",
        "question": "Teks soal...",
        "options": ["A", "B", "C", "D", "E"],
        "correctAnswers": [0, 3],
        "explanation": "Penjelasan 1–2 baris."
      }
    ]

JANGAN menambahkan teks lain di luar JSON.
Materi:
${htmlContent}
`;

    const rawText = await generateQuestions(prompt);

    let questions = [];
    try {
      questions = JSON.parse(rawText);
    } catch (e) {
      console.error("Gagal parse JSON dari Gemini:", rawText);
      return res.status(500).json({
        status: "error",
        message: "Format jawaban AI tidak valid",
      });
    }

    res.json({
      status: "success",
      tutorialId,
      questions,
    });
  } catch (error) {
    console.error(error.response?.data || error.message);
    res.status(500).json({
      status: "error",
      message: "Gagal generate soal",
    });
  }
};