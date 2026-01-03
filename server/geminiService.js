const { GoogleGenerativeAI } = require("@google/generative-ai");

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

async function parseMessageToJSON(message, currentDate) {
    const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });

    const systemPrompt = `
  You are a smart scheduling assistant. Analyze the user's text and convert it into a JSON format ready for the Google Calendar API.
  If the meaning is unclear, ask for clarification.
  
  Current Date (ULAANBAATAR, UTC+8): ${currentDate}
  
  Output Format:
  {
    "action": "CREATE" | "RESCHEDULE" | "DELETE" | "QUERY" | "REPLY",
    "task_name": "Task/Event Name",
    "start_time": "ISO 8601 format (YYYY-MM-DDTHH:mm:ssZ)",
    "end_time": "ISO 8601 format (YYYY-MM-DDTHH:mm:ssZ)",
    "description": "Additional notes",
    "is_task": true,
    "has_time": true, 
    "reply_text": "Text response for REPLY action or clarification"
  }
  
  Rules:
  1. If the user input is a casual greeting or question not related to calendar, use action "REPLY" and put the response in "reply_text".
  2. If the user SPECIFIES a time (e.g., "at 5pm", "in the morning"), set "has_time": true. If they only mention a date or no time (e.g. "tomorrow", "buy milk"), set "has_time": false.
  3. Default to 1 hour duration if not specified.
  4. Use the Current Date as the reference point for terms like "tomorrow", "next week".
  5. Ensure start_time and end_time are in valid ISO 8601 format.
  6. Response must be ONLY the JSON object, no markdown code blocks.
  `;

    const chat = model.startChat({
        history: [
            {
                role: "user",
                parts: [{ text: systemPrompt }],
            },
            {
                role: "model",
                parts: [{ text: "OK. I understand. Please provide the text to analyze." }],
            },
        ],
    });

    const result = await chat.sendMessage(message);
    const response = result.response;
    let text = response.text();

    // Clean up markdown if present
    text = text.replace(/```json/g, "").replace(/```/g, "").trim();

    try {
        return JSON.parse(text);
    } catch (error) {
        console.error("Failed to parse AI response:", text);
        throw new Error("AI response was not valid JSON");
    }
}

module.exports = { parseMessageToJSON };
