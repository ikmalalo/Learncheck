import { getTutorialContent } from "../services/dicodingService.js";
import { generateQuestions } from "../services/geminiService.js";
import { Groq } from "groq-sdk";
export const generateQuiz = async (req, res) => {
  try {
    const tutorialId = req.params.tutorialId;

    // 1. Ambil materi dari Dicoding Mock API
    const htmlContent = await getTutorialContent(tutorialId);

    // 2. Prompt 
    const prompt = `
    Buatkan 3 soal formatif berdasarkan materi berikut.
    perhatikan instruksi saya di options tiap soal dan harus ada berapa options, jangan mengirim options kurang atau lebih dari yang saya instruksikan.

    Your response must ONLY contain the object.
  Do not include any introductory text, explanations, or additional formatting.
  Send the response in the following string format. Your entire response/output should consist of a single string object {}. Your response must begin with { and end with } 
  and you will NOT wrap it within JSON markdown markers.
  {
    "result": [
        {
          "type": "multiple_choice",
          "question": "Teks soal...",
          "options": ["A", "B", "C", "D"] -> ini harus 4 options tidak boleh kurang atau lebih, 
          "correctAnswers": [1],
          "explanation": "Penjelasan minimal 2 paragraf"
        },
        {
          "type": "multiple_answer",
          "question": "Teks soal...",
          "options": ["A", "B", "C", "D", "E"] -> ini harus 5 options tidak boleh kurang atau lebih,
          "correctAnswers": [0, 3],
          "explanation": "Penjelasan minimal 2 paragraf"
        },
        {
          "type": "multiple_Answer",
          "question": "Teks soal...",
          "options": ["A", "B", "C", "D", "E"] -> ini harus 5 options tidak boleh kurang atau lebih,
          "correctAnswers": [0, 3],
          "explanation": "Penjelasan minimal 2 paragraf"
        }
      ]
  }

kirim sama persis seperti yang saya minta, JANGAN menambahkan teks apapun diluar json.
Hanya Kirim Array tidak usah ada pengantar atau penutup.
Materi:
${htmlContent}
`;

    let rawText ;
    rawText = await requestgemini(prompt);
    if (!rawText) {
      const groq = new Groq({ apiKey: process.env.GROQ_API_KEY });
        const result = await groq.chat.completions.create({
            messages: [
                {
                    role: 'user',
                    content: prompt,
                },
            ],
            model: 'llama-3.1-8b-instant',
        });

        const text = result.choices[0]?.message?.content || '';
        rawText = text;

            
    }
    
    let questions = [];
    try {
      
      let data = rawText;
			if (rawText.includes('json```') || rawText.includes('```')) {
				data = rawText.replace(/json|```/g, '');
          }
      const parsed = JSON.parse(data);
      console.log("parsed:", parsed);
      questions = parsed.result;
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
    const requestgemini = async (prompt) => {
      
      try {
        const result = await generateQuestions(prompt);
        return result;
      } catch (error) {
        console.error("Error saat memanggil Gemini:", error);
        return false;
      }
    }