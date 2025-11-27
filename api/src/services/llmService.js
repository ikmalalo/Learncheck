import { generateGemini } from "./geminiService.js"
import { generateGroq } from "./groqService.js";

export const requestLLM = async (prompt) => {
    const timeout = (ms) => 
        new Promise((_, reject) => setTimeout(() => reject(new Error("TIMEOUT")), ms));

    const start = performance.now();

    try {
        const result = await Promise.race([
            generateGemini(prompt),
            timeout(2800)
        ]);

        console.log("Gemini time:", performance.now() - start, "ms");
        return result;
    } catch (err) {
        console.log("Gemini gagal: ", err.message, "\nfallback Groq");

        return await generateGroq(prompt);
    }
};