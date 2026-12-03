
function speak(message) {
  if (!window.speechSynthesis) return;

  window.speechSynthesis.cancel();

  const speech = new SpeechSynthesisUtterance(message);
  speech.lang = "en-IN";
  speech.rate = 0.9;
  speech.volume = 1;

  window.speechSynthesis.speak(speech);
}


const button = document.getElementById("execute");
const input = document.getElementById("command");
const result = document.getElementById("result");

function speakAndWait(message) {
  return new Promise((resolve) => {
    if (!window.speechSynthesis) {
      resolve();
      return;
    }

    window.speechSynthesis.cancel();

    const speech = new SpeechSynthesisUtterance(message);
    speech.lang = "en-IN";
    speech.rate = 0.95;
    speech.volume = 1;

    let finished = false;

    const timeout = setTimeout(finish, 12000);

    function finish() {
      if (finished) return;
      finished = true;
      clearTimeout(timeout);
      resolve();
    }

    speech.onend = finish;
    speech.onerror = finish;

    window.speechSynthesis.speak(speech);
  });
}


async function understandCommand(command) {
  const response = await fetch("http://127.0.0.1:8766/command", {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify({ command })
  });

  if (!response.ok) {
    throw new Error("AI server returned HTTP " + response.status);
  }

  const task = await response.json();

  const websites = {
  youtube: "https://www.youtube.com",
  google: "https://www.google.com",
  wikipedia: "https://www.wikipedia.org",
  github: "https://github.com",
  linkedin: "https://www.linkedin.com"
};

  let url;

  if (task.action === "youtube_search") {
    if (typeof task.query !== "string" || !task.query.trim()) {
      throw new Error("Invalid YouTube search query");
    }

    url = "https://www.youtube.com/results?search_query=" +
          encodeURIComponent(task.query);

  } else if (task.action === "google_search") {
    if (typeof task.query !== "string" || !task.query.trim()) {
      throw new Error("Invalid Google search query");
    }

    url = "https://www.google.com/search?q=" +
          encodeURIComponent(task.query);

  } else if (task.action === "github_search") {
  if (typeof task.query !== "string" || !task.query.trim()) {
    throw new Error("Invalid GitHub search query");
  }

  url = "https://github.com/search?q=" +
        encodeURIComponent(task.query) +
        "&type=repositories";

  } else if (task.action === "open_website") {
    url = websites[task.website];

    if (!url) {
      throw new Error("Unsupported website");
    }

  } else {
    throw new Error("Unsupported AI action");
  }

  return {
    url,
    reply: typeof task.reply === "string" && task.reply.trim()
      ? task.reply.slice(0, 200)
      : "Opening your requested page."
  };
}

button.addEventListener("click", async () => {
  const command = input.value.trim();

  if (!command) {
    result.textContent = "Please enter an instruction.";
    return;
  }

  button.disabled = true;
  result.textContent = "🧠 Asking Qwen AI...";

  try {
    const task = await understandCommand(command);

    result.textContent = "🤖 " + task.reply;

    await speakAndWait(task.reply);

    await chrome.tabs.create({ url: task.url });

    result.textContent = "✅ Opened successfully!";
  } catch (error) {
    result.textContent = "❌ " + error.message;
  } finally {
    button.disabled = false;
  }
});

const mic = document.getElementById("mic");

let recognition;
let silenceTimer;
let finalTranscript = "";
let listening = false;

mic.addEventListener("click", () => {
  if (listening) {
    recognition.stop();
    return;
  }

  const SpeechRecognition =
    window.SpeechRecognition ||
    window.webkitSpeechRecognition;

  if (!SpeechRecognition) {
    result.textContent = "Speech recognition is not supported.";
    return;
  }

  recognition = new SpeechRecognition();

  recognition.lang = "en-IN";
  recognition.continuous = true;
  recognition.interimResults = true;

  finalTranscript = "";
  listening = true;

  mic.textContent = "🔴 Listening...";
  result.textContent = "🎙️ Speak your command...";

  function scheduleExecution() {
    clearTimeout(silenceTimer);

    silenceTimer = setTimeout(() => {
      if (!listening) return;
      listening = false;
      recognition.stop();

      if (input.value.trim()) {
        result.textContent = "🤖 Executing voice command...";
        button.click();
      }
    }, 2500);
  }

  recognition.onresult = (event) => {
    let interimTranscript = "";

    for (let i = event.resultIndex; i < event.results.length; i++) {
      const transcript = event.results[i][0].transcript;

      if (event.results[i].isFinal) {
        finalTranscript += transcript + " ";
      } else {
        interimTranscript += transcript;
      }
    }

    input.value =
      (finalTranscript + interimTranscript).trim();

    scheduleExecution();
  };

  recognition.onerror = (event) => {
    clearTimeout(silenceTimer);
    listening = false;
    mic.textContent = "🎙️ Speak Command";
    result.textContent = "❌ Microphone error: " + event.error;
  };

  recognition.onend = () => {
    clearTimeout(silenceTimer);
    listening = false;
    mic.textContent = "🎙️ Speak Command";
  };

  recognition.start();
});
