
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

function understandCommand(command) {
  const text = command.trim();

  const openMatch = text.match(
    /^(?:please\s+)?(?:open|go to|launch)\s+(youtube|google|wikipedia)(?:\s+for me)?[.!]?$/i
  );

  if (openMatch) {
    const site = openMatch[1].toLowerCase();

    const websites = {
      youtube: "https://www.youtube.com",
      google: "https://www.google.com",
      wikipedia: "https://www.wikipedia.org"
    };

    return {
      url: websites[site],
      reply: `Opening ${site} for you.`
    };
  }

  const youtubeMatch = text.match(
    /^(?:please\s+)?(?:search|find|look up)\s+(?:on\s+)?youtube\s+(?:for\s+)?(.+)$/i
  );

  if (youtubeMatch) {
    const query = youtubeMatch[1].trim();

    return {
      url: "https://www.youtube.com/results?search_query=" +
           encodeURIComponent(query),
      reply: `Sure! Searching YouTube for ${query}.`
    };
  }

  const googleQuery = text
    .replace(/^(?:please\s+)?(?:search|find|look up)\s+(?:on\s+)?(?:google\s+)?(?:for\s+)?/i, "")
    .trim();

  if (!googleQuery) {
    return null;
  }

  return {
    url: "https://www.google.com/search?q=" +
         encodeURIComponent(googleQuery),
    reply: `Searching Google for ${googleQuery}.`
  };
}

button.addEventListener("click", async () => {
  const command = input.value.trim();

  if (!command) {
    result.textContent = "Please enter an instruction.";
    return;
  }

  const task = understandCommand(command);

  if (!task) {
    result.textContent = "Please enter a valid instruction.";
    return;
  }

  button.disabled = true;
  result.textContent = "🤖 " + task.reply;

  try {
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
