// ================= NEW: Global Chart Variable =================
let myChart = null;

// ================= Existing Admin Code (Kept Intact) =================
async function loadReports() {
    // FIXED: Updated URL to match server.js API route
    const res = await fetch("http://localhost:5000/api/reports");
    const data = await res.json();

    const container = document.getElementById("reports");
    container.innerHTML = "";

    // NEW: Counters for the Pie Chart
    let resolved = 0;
    let pending = 0;

    data.reverse().forEach(r => {
        // NEW: Increment counters based on status
        if (r.status === 'cleaned') resolved++;
        else pending++;

        const div = document.createElement("div");

        div.style.border = "1px solid #ddd";
        div.style.padding = "10px";
        div.style.marginTop = "10px";
        div.style.borderRadius = "10px";
        div.style.background = "white"; // Added for better visibility

        // FIXED: Image src now uses the database path
        // NEW: Added a Delete Button and passed r._id to markDone
        div.innerHTML = `
            <div style="display: flex; justify-content: space-between;">
                <div>
                    <p><b>User:</b> ${r.username || "Anonymous"}</p>
                    <p><b>Location:</b> ${typeof r.location === 'object' ? r.location.address : r.location}</p>
                </div>
                <button onclick="deleteReport('${r._id}')" style="background:none; border:none; color:red; cursor:pointer; font-size:18px;">
                    <i class="fa-solid fa-trash-can"></i>
                </button>
            </div>
            <img src="${r.image}" width="100%" style="border-radius: 5px; margin: 10px 0;">
            <button onclick="markDone(this, '${r._id}')" style="width:100%; padding:10px; border-radius:5px; border:none; cursor:pointer; background:${r.status === 'cleaned' ? 'gray' : '#4CAF50'}; color:white;">
                ${r.status === 'cleaned' ? '✅ Cleaned' : 'Mark Cleaned'}
            </button>
        `;

        container.appendChild(div);
    });

    // NEW: Update the visual dashboard
    updateDashboard(resolved, pending);
}

// FIXED: Now updates the database and refreshes the chart
async function markDone(btn, reportId) {
    btn.innerText = "✅ Cleaned";
    btn.style.background = "gray";

    await fetch(`http://localhost:5000/api/reports/${reportId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'cleaned', resolver: 'Admin' })
    });
    
    loadReports(); // Refresh to update chart numbers
}

// NEW: Delete Function
async function deleteReport(id) {
    if (confirm("Delete this report?")) {
        await fetch(`http://localhost:5000/api/reports/${id}`, {
            method: 'DELETE'
        });
        loadReports();
    }
}

// NEW: Chart and Stats Logic
function updateDashboard(resolved, pending) {
    if(document.getElementById('resolvedCount')) document.getElementById('resolvedCount').innerText = resolved;
    if(document.getElementById('pendingCount')) document.getElementById('pendingCount').innerText = pending;

    const ctx = document.getElementById('statusChart')?.getContext('2d');
    if (ctx) {
        if (myChart) myChart.destroy();
        myChart = new Chart(ctx, {
            type: 'doughnut',
            data: {
                labels: ['Resolved', 'Pending'],
                datasets: [{
                    data: [resolved, pending],
                    backgroundColor: ['#4CAF50', '#FF9800'],
                    borderWidth: 1
                }]
            },
            options: { maintainAspectRatio: false, plugins: { legend: { display: false } } }
        });
    }
}

loadReports();

// ================= Voice Assistant Feature (Kept EXACTLY Intact) =================
const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;

if (SpeechRecognition) {
    const recognition = new SpeechRecognition();
    recognition.lang = 'en-US';
    recognition.interimResults = false;

    // Create floating voice button
    const voiceBtn = document.createElement("button");
    voiceBtn.innerText = "🎤 Voice Admin";
    voiceBtn.style.position = "fixed";
    voiceBtn.style.bottom = "20px";
    voiceBtn.style.right = "20px";
    voiceBtn.style.padding = "10px 20px";
    voiceBtn.style.borderRadius = "10px";
    voiceBtn.style.background = "#4CAF50";
    voiceBtn.style.color = "white";
    voiceBtn.style.border = "none";
    voiceBtn.style.cursor = "pointer";
    voiceBtn.style.zIndex = "1000";
    document.body.appendChild(voiceBtn);

    // Start listening on button click
    voiceBtn.addEventListener("click", () => {
        speak("Listening for admin command. Say read reports, mark all cleaned, or stop reading.");
        recognition.start();
    });

    recognition.addEventListener("result", (event) => {
        const transcript = event.results[0][0].transcript.toLowerCase();
        console.log('Voice Command:', transcript);
        handleVoiceCommand(transcript);
    });

    // Text-to-speech helper
    function speak(text) {
        const utterance = new SpeechSynthesisUtterance(text);
        speechSynthesis.speak(utterance);
    }

    // Async speak helper to wait for speech to finish
    function speakAsync(text) {
        return new Promise(resolve => {
            const utterance = new SpeechSynthesisUtterance(text);
            utterance.onend = resolve;
            speechSynthesis.speak(utterance);
        });
    }

    // Handle voice commands
    async function handleVoiceCommand(command) {
        const reportsContainer = document.getElementById("reports");
        const reports = Array.from(reportsContainer.children);

        if (command.includes("read reports")) {
            if (reports.length === 0) {
                speak("No reports available right now.");
                return;
            }
            await speakAsync(`You have ${reports.length} reports. Reading all reports now.`);
            for (let i = 0; i < reports.length; i++) {
                const r = reports[i];
                const loc = r.querySelector("p:nth-child(2)").innerText;
                const btnText = r.querySelector("button:last-child").innerText;
                const status = btnText === "✅ Cleaned" ? "already cleaned" : "not cleaned yet";
                await speakAsync(`Report ${i + 1}: ${loc}. Status: ${status}.`);
            }
        } else if (command.includes("mark all cleaned")) {
            reports.forEach(r => {
                const btn = r.querySelector("button:last-child");
                if (btn && btn.innerText !== "✅ Cleaned") {
                    btn.click(); // This will trigger the markDone function
                }
            });
            speak("All reports marked as cleaned.");
        } else if (command.includes("stop reading")) {
            speechSynthesis.cancel();
            speak("Stopped reading reports.");
        } else {
            speak("Command not recognized.");
        }
    }
}