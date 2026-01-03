const { google } = require('googleapis');

const oauth2Client = new google.auth.OAuth2(
    process.env.GOOGLE_CLIENT_ID,
    process.env.GOOGLE_CLIENT_SECRET,
    process.env.GOOGLE_REDIRECT_URI
);

// In-memory store for tokens (Replace with database in production)
let userTokens = null;

function getAuthURL() {
    const scopes = [
        'https://www.googleapis.com/auth/calendar',
        'https://www.googleapis.com/auth/calendar.events',
        'https://www.googleapis.com/auth/tasks'
    ];

    return oauth2Client.generateAuthUrl({
        access_type: 'offline', // CRITICAL: ensures we get a refresh_token
        prompt: 'consent',      // CRITICAL: forces consent screen to ensure refresh_token is returned
        scope: scopes,
    });
}

async function handleOAuthCallback(code) {
    const { tokens } = await oauth2Client.getToken(code);
    userTokens = tokens; // Store globally/DB
    oauth2Client.setCredentials(tokens);
    console.log("Tokens acquired. Refresh Token present?", !!tokens.refresh_token);
    return tokens;
}

async function createCalendarEvent(eventData) {
    if (!userTokens) throw new Error("User not authenticated");

    const calendar = google.calendar({ version: 'v3', auth: oauth2Client });

    const event = {
        summary: eventData.task_name,
        description: eventData.description,
        start: {
            dateTime: eventData.start_time,
        },
        end: {
            dateTime: eventData.end_time,
        },
        extendedProperties: {
            private: {
                is_task: eventData.is_task ? 'true' : 'false',
                status: 'PENDING'
            }
        }
    };

    const res = await calendar.events.insert({
        calendarId: 'primary',
        resource: event,
    });

    return res.data;
}

async function createGoogleTask(taskData) {
    if (!userTokens) throw new Error("User not authenticated");

    const service = google.tasks({ version: 'v1', auth: oauth2Client });

    let title = taskData.task_name;

    if (taskData.start_time) {
        task.due = new Date(taskData.start_time).toISOString();
        // WORKAROUND: Google Tasks API discards time in 'due' field.
        // We prepend the time to the title so the user sees it.
        const dateObj = new Date(taskData.start_time);
        const timeStr = dateObj.toLocaleTimeString('mn-MN', { hour: '2-digit', minute: '2-digit', hour12: false, timeZone: 'Asia/Ulaanbaatar' });
        title = `[${timeStr}] ${title}`;
    }

    const task = {
        title: title,
        notes: taskData.description,
    };

    if (taskData.start_time) {
        task.due = new Date(taskData.start_time).toISOString();
    }

    const res = await service.tasks.insert({
        tasklist: '@default',
        resource: task,
    });

    return res.data;
}

async function listEvents() {
    if (!userTokens) throw new Error("User not authenticated");
    const calendar = google.calendar({ version: 'v3', auth: oauth2Client });
    const res = await calendar.events.list({
        calendarId: 'primary',
        timeMin: new Date().toISOString(),
        maxResults: 10,
        singleEvents: true,
        orderBy: 'startTime',
    });
    return res.data.items;
}

async function findOverdueTasks() {
    if (!userTokens) throw new Error("User not authenticated");
    const calendar = google.calendar({ version: 'v3', auth: oauth2Client });

    const now = new Date();
    const yesterday = new Date(now);
    yesterday.setDate(yesterday.getDate() - 2); // Check last 48 hours to be safe

    const res = await calendar.events.list({
        calendarId: 'primary',
        timeMin: yesterday.toISOString(),
        timeMax: now.toISOString(),
        singleEvents: true,
        privateExtendedProperty: ['is_task=true', 'status=PENDING'],
    });

    return res.data.items || [];
}

async function rescheduleEvent(eventId, newStartTime, newEndTime) {
    if (!userTokens) throw new Error("User not authenticated");
    const calendar = google.calendar({ version: 'v3', auth: oauth2Client });

    const res = await calendar.events.patch({
        calendarId: 'primary',
        eventId: eventId,
        resource: {
            start: { dateTime: newStartTime },
            end: { dateTime: newEndTime },
            description: `[Rescheduled]`, // Simple marker
        },
    });
    return res.data;
}

module.exports = {
    getAuthURL,
    handleOAuthCallback,
    createCalendarEvent,
    createGoogleTask,
    listGoogleTasks,
    updateGoogleTask,
    listEvents,
    findOverdueTasks,
    rescheduleEvent,
    oauth2Client
};
