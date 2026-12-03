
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

button.addEventListener("click", async () => {
  const command = input.value.trim();

  if (!command) {
    result.textContent = "Please enter an instruction.";
    return;
  }

  let url;

  if (/youtube/i.test(command)) {
    const query = command
      .replace(/^search\s+(youtube\s+)?(for\s+)?/i, "")
      .trim();

    url = "https://www.youtube.com/results?search_query="
      + encodeURIComponent(query);

  } else {
    const query = command
      .replace(/^search\s+(google\s+)?(for\s+)?/i, "")
      .trim();

    url = "https://www.google.com/search?q="
      + encodeURIComponent(query);
  }

  button.disabled = true;
  result.textContent = "Opening in Chrome...";

  try {
    
    speak("Opening your requested website.");

    await new Promise(resolve => {
      setTimeout(resolve, 5000);
    });

    await chrome.tabs.create({ url });


    result.textContent = "✅ Opened successfully!";
    speak("Your requested page has been opened.");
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
