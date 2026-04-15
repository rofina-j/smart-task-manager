// =====================
// INIT APP
// =====================
document.addEventListener('DOMContentLoaded', () => {
    getTasks();
    initChart();
    checkReminders();
});

let taskChart;

// =====================
// 1. TASK LOGIC
// =====================

function addTask() {
    const input = document.getElementById('taskInput');
    const priority = document.getElementById('prioritySelect').value;
    const timeInput = prompt("Set reminder in minutes? (Leave blank for none)", "0");

    if (input.value.trim() === "") return;

    const taskObj = {
        id: Date.now(),
        text: input.value,
        priority: priority,
        completed: false,
        createdAt: new Date(),
        reminderTime: timeInput > 0 ? Date.now() + (timeInput * 60000) : null
    };

    renderTask(taskObj);
    saveLocalTask(taskObj);
    updateChart();

    if (taskObj.reminderTime) {
        alert(`Reminder set for "${taskObj.text}" in ${timeInput} minutes.`);
    }

    input.value = "";
}

function renderTask(task) {
    const list = document.querySelector(`#${task.priority} .task-list`);
    const li = document.createElement('li');

    li.className = 'task-item';
    li.setAttribute('data-id', task.id);

    li.innerHTML = `
        <span onclick="toggleComplete(${task.id})">${task.text}</span>
        <div class="actions">
            <button class="del-btn" onclick="removeTask(this)">✕</button>
        </div>
    `;

    list.appendChild(li);
}

// =====================
// 2. LOCAL STORAGE
// =====================

function saveLocalTask(task) {
    let tasks = JSON.parse(localStorage.getItem('tasks')) || [];
    tasks.push(task);
    localStorage.setItem('tasks', JSON.stringify(tasks));
}

function getTasks() {
    let tasks = JSON.parse(localStorage.getItem('tasks')) || [];
    tasks.forEach(task => renderTask(task));
}

// FIX: REMOVE TASK
function removeTask(btn) {
    const li = btn.parentElement.parentElement;
    const id = li.getAttribute('data-id');

    let tasks = JSON.parse(localStorage.getItem('tasks')) || [];
    tasks = tasks.filter(t => t.id != id);

    localStorage.setItem('tasks', JSON.stringify(tasks));

    li.remove();
    updateChart();
}

// =====================
// 3. REMINDERS
// =====================

function checkReminders() {
    setInterval(() => {
        let tasks = JSON.parse(localStorage.getItem('tasks')) || [];
        const now = Date.now();

        tasks.forEach(task => {
            if (task.reminderTime && now >= task.reminderTime) {
                showNotification(task.text);
                task.reminderTime = null;
                localStorage.setItem('tasks', JSON.stringify(tasks));
            }
        });
    }, 10000);
}

function showNotification(taskText) {
    alert(`⏰ REMINDER: ${taskText}`);
}

// =====================
// 4. CHART
// =====================

function initChart() {
    const ctx = document.getElementById('analyticsChart').getContext('2d');

    taskChart = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: ['Urgent', 'Schedule', 'Delegate', 'Eliminate'],
            datasets: [{
                data: [0, 0, 0, 0],
                backgroundColor: ['#ff5f6d', '#ffc371', '#4facfe', '#00f2fe'],
                borderWidth: 0
            }]
        },
        options: {
            plugins: { legend: { position: 'bottom' } },
            cutout: '70%'
        }
    });

    updateChart();
}

function updateChart() {
    let tasks = JSON.parse(localStorage.getItem('tasks')) || [];

    // update total count
    const totalCountSpan = document.getElementById('totalCount');
    if (totalCountSpan) {
        totalCountSpan.innerText = tasks.length;
    }

    // count priorities
    const counts = { q1: 0, q2: 0, q3: 0, q4: 0 };

    tasks.forEach(t => {
        if (counts.hasOwnProperty(t.priority)) {
            counts[t.priority]++;
        }
    });

    if (taskChart) {
        taskChart.data.datasets[0].data = [
            counts.q1,
            counts.q2,
            counts.q3,
            counts.q4
        ];
        taskChart.update();
    }
}

// =====================
// 5. CHATBOT UI
// =====================

async function sendChat() {
    const input = document.getElementById("chatInput");
    const msg = input.value.trim();
    if (!msg) return;

    addMessage("You", msg);
    input.value = "";

    addMessage("AI", "Typing... ⏳");

    const reply = await sendToAI(msg);

    const chatBox = document.getElementById("chatMessages");
    chatBox.lastChild.remove();

    addMessage("AI", reply);
}

function addMessage(sender, text) {
    const chatBox = document.getElementById("chatMessages");

    const div = document.createElement("div");
    div.style.margin = "5px 0";

    div.innerHTML = `<b>${sender}:</b> ${text}`;

    chatBox.appendChild(div);
    chatBox.scrollTop = chatBox.scrollHeight;
}

// =====================
// 6. AI API CALL
// =====================

async function sendToAI(text) {
    try {
        const tasks = JSON.parse(localStorage.getItem('tasks')) || [];

        const res = await fetch("http://localhost:5000/ai", {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({
                text,
                tasks
            })
        });

        const data = await res.json();
        console.log("AI RESPONSE:", data);

        if (data.error) {
            return "AI Error: " + data.error.message;
        }

        const aiText = data?.choices?.[0]?.message?.content;

        if (!aiText) {
            return "No response from AI";
        }

        return aiText;

    } catch (err) {
        console.error(err);
        return "Server not reachable";
    }
}