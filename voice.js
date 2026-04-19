// voice.js (GLOBAL VOICE SYSTEM)

const SpeechRecognition =
  window.SpeechRecognition || window.webkitSpeechRecognition;

if (SpeechRecognition) {

  const recognition = new SpeechRecognition();
  recognition.continuous = true;
  recognition.interimResults = false;
  recognition.lang = "en-US";

  function speak(text) {
    window.speechSynthesis.cancel();
    const speech = new SpeechSynthesisUtterance(text);
    window.speechSynthesis.speak(speech);
  }

  function startVoice() {
    try {
      recognition.start();
      console.log("🎤 Voice started");
    } catch (e) {
      console.log("Voice already running");
    }
  }

  recognition.onresult = (event) => {
    const command =
      event.results[event.results.length - 1][0].transcript
        .toLowerCase()
        .trim();

    console.log("VOICE:", command);
    handleVoice(command);
  };

  recognition.onend = () => {
    setTimeout(() => startVoice(), 800);
  };

  function handleVoice(command) {

    // ================= NAVIGATION =================
    if (command.includes("home")) {
      speak("Opening home page");
      window.location.href = "index.html";
    }

    else if (command.includes("report")) {
      speak("Opening report page");
      window.location.href = "report.html";
    }

    else if (command.includes("admin")) {
      speak("Opening admin panel");
      window.location.href = "admin.html";
    }

    else if (command.includes("reward")) {
      speak("Opening rewards store");
      window.location.href = "rewards.html";
    }

    // ================= REPORT PAGE ACTIONS =================
    else if (command.includes("capture")) {
      speak("Capturing photo");
      document.getElementById("captureBtn")?.click();
    }

    else if (command.includes("submit")) {
      speak("Submitting report");
      document.getElementById("submitBtn")?.click();
    }

    else if (command.includes("location")) {
      speak("Detecting location");
      if (typeof detectLocation === "function") detectLocation();
    }

    else {
      speak("Command not recognized");
    }
  }

  // START ONLY AFTER CLICK (IMPORTANT)
  document.addEventListener("DOMContentLoaded", () => {
    const btn = document.getElementById("voiceBtn");

    if (btn) {
      btn.addEventListener("click", async () => {
        try {
          await navigator.mediaDevices.getUserMedia({ audio: true });
          speak("Voice assistant activated. Say home, report, admin or reward");
          startVoice();
        } catch (err) {
          alert("Allow microphone access");
        }
      });
    }
  });

} else {
  alert("Speech recognition not supported in this browser");
}