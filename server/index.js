const express = require('express');
const cors = require('cors');
require('dotenv').config();

const { getAuthURL, handleOAuthCallback, createCalendarEvent, createGoogleTask, listEvents } = require('./calendarService');
const { parseMessageToJSON } = require('./geminiService');
const { checkAndReschedule } = require('./taskWatcher');

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

// Auth Routes
app.get('/auth/google', (req, res) => {
  const url = getAuthURL();
  res.redirect(url);
});

app.get('/auth/google/callback', async (req, res) => {
  const { code } = req.query;
  try {
    const tokens = await handleOAuthCallback(code);
    // In production, save tokens.refresh_token to DB associated with user
    res.redirect('http://localhost:5173?auth=success'); // Redirect to frontend
  } catch (error) {
    console.error("Auth Error:", error);
    res.status(500).send("Authentication failed");
  }
});

// Chat Route
app.post('/api/chat', async (req, res) => {
  const { message, timezoneOffset } = req.body;

  // Get current time in Ulaanbaatar (or user's timezone)
  // Using explicit UB time as requested, or calculating based on server time + offset
  const now = new Date();
  // Mongolia is UTC+8. Ideally we use the user's local time string passed from frontend
  // For now, hardcode/calc for demo or use server time
  const options = { timeZone: 'Asia/Ulaanbaatar', timeStyle: 'long', dateStyle: 'full' };
  const currentDateStr = new Intl.DateTimeFormat('mn-MN', options).format(now);

  try {
    // 1. Parse with Gemini
    const aiResponse = await parseMessageToJSON(message, currentDateStr);
    console.log("AI Parsed:", aiResponse);

    let result = null;

    // 2. Execute Action
    // 2. Execute Action
    if (aiResponse.action === 'CREATE') {
      if (aiResponse.is_task) {
        // ALWAYS use Google Tasks for tasks (user wants checkmarks on grid)
        result = await createGoogleTask(aiResponse);
        result.type = 'task';
      } else {
        result = await createCalendarEvent(aiResponse);
        result.type = 'event';
      }
    } else if (aiResponse.action === 'QUERY') {
      result = await listEvents();
    }

    res.json({ ai: aiResponse, result });
  } catch (error) {
    console.error("Chat Error:", error);
    res.status(500).json({ error: error.message });
  }
});

// Watcher Trigger (Manual for Testing)
app.post('/api/watcher/run', async (req, res) => {
  try {
    const results = await checkAndReschedule();
    res.json({ success: true, rescheduled_count: results.length, details: results });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.get('/', (req, res) => {
  res.send('Smart Calendar Assistant Server Running');
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
