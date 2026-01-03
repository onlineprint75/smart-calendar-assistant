const { listGoogleTasks, updateGoogleTask } = require('./calendarService');

async function checkAndReschedule() {
    try {
        console.log("Running Task Watcher (Google Tasks)...");
        const tasks = await listGoogleTasks();

        const now = new Date();
        // Normalize 'now' to start of today for comparison (YYYY-MM-DD) -> ISO string
        // Google Tasks 'due' is RFC 3339 timestamp (YYYY-MM-DDT00:00:00.000Z)

        // Let's define "overdue" as due date < today's date (ignoring time)
        const todayStr = now.toISOString().split('T')[0];

        const overdueTasks = tasks.filter(t => {
            if (!t.due) return false; // No due date = not overdue
            const dueDateStr = new Date(t.due).toISOString().split('T')[0];
            return dueDateStr < todayStr;
        });

        console.log(`Found ${overdueTasks.length} overdue tasks.`);

        const results = [];

        // Calculate "Tomorrow"
        const tomorrow = new Date(now);
        tomorrow.setDate(tomorrow.getDate() + 1);
        tomorrow.setHours(9, 0, 0, 0); // User requested 9 AM, but API might truncate time.
        // We set it anyway. 

        for (const task of overdueTasks) {
            console.log(`Rescheduling task: ${task.title}`);
            const updated = await updateGoogleTask(task.id, {
                due: tomorrow.toISOString()
            });
            results.push(updated);
        }

        return results;

    } catch (error) {
        console.error("Task Watcher Error:", error);
        return [];
    }
}

module.exports = { checkAndReschedule };
