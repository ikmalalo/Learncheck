import axios from "axios";

export const generateQuestions = async (prompt) => {
  const API_KEY = process.env.GEMINI_API_KEY;

  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${API_KEY}`;

  const res = await axios.post(url, {
    contents: [
      {
        parts: [{ text: prompt }],
      },
    ],
  });

  let text =
    res.data?.candidates?.[0]?.content?.parts?.[0]?.text || "[]";

  // 🔥 BERSIHKAN CODE BLOCK MARKDOWN DARI GEMINI
  text = text
    .replace(/```json/gi, "")  // hapus ```json
    .replace(/```/g, "")       // hapus ```
    .trim();

  return text;
};
