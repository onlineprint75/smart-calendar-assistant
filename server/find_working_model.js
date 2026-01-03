const { GoogleGenerativeAI } = require("@google/generative-ai");
const fs = require('fs');
require('dotenv').config();

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

async function findWorkingModel() {
    let models = [];
    try {
        const data = fs.readFileSync('available_models.json', 'utf8');
        const json = JSON.parse(data);
        if (json.models) {
            models = json.models
                .filter(m => m.supportedGenerationMethods.includes('generateContent'))
                .map(m => m.name.replace('models/', ''));
        }
    } catch (e) {
        console.error("Error reading models file:", e.message);
        return;
    }

    console.log(`Found ${models.length} candidate models. Testing...`);

    for (const modelName of models) {
        console.log(`Testing ${modelName}...`);
        try {
            const model = genAI.getGenerativeModel({ model: modelName });
            const result = await model.generateContent("Test");
            const response = await result.response;
            console.log(`SUCCESS: ${modelName} works!`);
            console.log(`Response: ${response.text()}`);
            return; // Exit after finding first working model
        } catch (error) {
            console.log(`FAILED: ${modelName} - ${error.message.split('\n')[0]}`);
        }
    }
    console.log("No working models found.");
}

findWorkingModel();
