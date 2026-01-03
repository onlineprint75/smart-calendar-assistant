const { GoogleGenerativeAI } = require("@google/generative-ai");
require('dotenv').config();

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

async function listModels() {
    try {
        const model = genAI.getGenerativeModel({ model: "gemini-2.0-flash-lite-preview-02-05" });
        console.log("Attempting to use gemini-2.0-flash-lite-preview-02-05...");
        // Try generating content to be sure
        const result = await model.generateContent("Hello, are you working?");
        const response = await result.response;
        console.log("gemini-2.0-flash-lite-preview-02-05 response:", response.text());
        console.log("gemini-2.0-flash-lite-preview-02-05 is working!");
    } catch (error) {
        console.error("gemini-2.0-flash-lite-preview-02-05 failed:", error.message);
    }

    try {
        const modelFlash = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });
        console.log("Attempting to use gemini-1.5-flash...");
        await modelFlash.countTokens("Test");
        console.log("gemini-1.5-flash is working!");
    } catch (error) {
        console.error("gemini-1.5-flash failed:", error.message);
    }

    // Unfortunately, listModels isn't directly exposed on genAI instance in some versions or requires specific setup.
    // Unless we use the ModelService.
    // Actually, checking the docs, genAI doesn't have listModels. We mostly just guess.
    // But let's try 'gemini-pro' again with the new library.

    try {
        const modelPro = genAI.getGenerativeModel({ model: "gemini-pro" });
        console.log("Attempting to use gemini-pro...");
        await modelPro.countTokens("Test");
        console.log("gemini-pro is working!");
    } catch (error) {
        console.error("gemini-pro failed:", error.message);
    }
}

listModels();
