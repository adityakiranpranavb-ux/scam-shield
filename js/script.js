"use strict";

const menuToggle = document.querySelector(".menu-toggle");
const primaryNavigation = document.querySelector("#primary-navigation");
const toastRegion = document.querySelector("#toast-region");
const fridayForm = document.querySelector("#friday-form");
const fridayInput = document.querySelector("#friday-input");
const fridayStatus = document.querySelector("#friday-status");
const voiceInputButton = document.querySelector("#voice-input-button");
const speechToggle = document.querySelector("#speech-toggle");
const speechVoiceSelect = document.querySelector("#friday-voice-select");
const cursorGlow = document.querySelector(".cursor-glow");
let toastTimeout;

function showNotice(message) {
  if (!toastRegion) return;
  window.clearTimeout(toastTimeout);
  toastRegion.replaceChildren();

  const notice = document.createElement("div");
  notice.className = "toast-message";
  notice.textContent = message;
  toastRegion.append(notice);

  toastTimeout = window.setTimeout(() => notice.remove(), 5000);
}

function closeNavigation() {
  if (!menuToggle || !primaryNavigation) return;
  menuToggle.setAttribute("aria-expanded", "false");
  menuToggle.setAttribute("aria-label", "Open navigation");
  primaryNavigation.classList.remove("is-open");
}

if (menuToggle && primaryNavigation) {
  menuToggle.addEventListener("click", () => {
    const isExpanded = menuToggle.getAttribute("aria-expanded") === "true";
    menuToggle.setAttribute("aria-expanded", String(!isExpanded));
    menuToggle.setAttribute("aria-label", isExpanded ? "Open navigation" : "Close navigation");
    primaryNavigation.classList.toggle("is-open", !isExpanded);
  });

  primaryNavigation.addEventListener("click", (event) => {
    if (event.target instanceof Element && event.target.closest("a")) closeNavigation();
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") closeNavigation();
  });
}

if (
  cursorGlow &&
  window.matchMedia("(pointer: fine)").matches &&
  !window.matchMedia("(prefers-reduced-motion: reduce)").matches
) {
  const nonEmptyTargets = "a, button, input, select, textarea, img, svg, p, h1, h2, h3, h4, article, li, label, strong, small, .tool-card, .overview-card, .activity-panel, .activity-row, .chat-preview, .chat-message, .chat-notice, .chat-footnote, .footer-column, .footer-note";

  document.addEventListener("pointermove", (event) => {
    if (event.pointerType === "touch") return;
    cursorGlow.style.setProperty("--cursor-x", `${event.clientX}px`);
    cursorGlow.style.setProperty("--cursor-y", `${event.clientY}px`);
    const target = event.target instanceof Element ? event.target : null;
    const isOpenBackground = target && target.closest("section, .site-header, .site-footer");
    cursorGlow.classList.toggle("is-visible", Boolean(isOpenBackground && !target.closest(nonEmptyTargets)));
  }, { passive: true });

  document.addEventListener("pointerleave", () => cursorGlow.classList.remove("is-visible"));
  window.addEventListener("blur", () => cursorGlow.classList.remove("is-visible"));
}

document.querySelectorAll(".tool-card").forEach((card) => {
  const icon = card.querySelector(".tool-icon");
  const action = card.querySelector("[data-tool]");
  const toolName = card.querySelector("h3")?.textContent.trim();
  if (!icon || !action || !toolName) return;

  icon.setAttribute("role", "button");
  icon.setAttribute("tabindex", "0");
  icon.setAttribute("aria-label", `Preview ${toolName}`);

  const activateTool = () => action.click();
  icon.addEventListener("click", activateTool);
  icon.addEventListener("keydown", (event) => {
    if (event.key !== "Enter" && event.key !== " ") return;
    event.preventDefault();
    activateTool();
  });
});

document.querySelectorAll("[data-tool]").forEach((button) => {
  button.addEventListener("click", () => {
    showNotice(`${button.dataset.tool} is a preview. Analysis is not available yet, and no data was submitted.`);
  });
});

const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
let speechRecognition;
let submitVoiceOnEnd = false;
let voiceTranscriptReady = false;

function setListening(isListening) {
  if (!voiceInputButton) return;
  voiceInputButton.classList.toggle("is-listening", isListening);
  voiceInputButton.setAttribute("aria-pressed", String(isListening));
  voiceInputButton.setAttribute("aria-label", isListening ? "Stop voice input" : "Start voice input");
}

if (voiceInputButton) {
  if (!SpeechRecognition) {
    voiceInputButton.addEventListener("click", () => {
      showNotice("Voice input is not supported in this browser. You can still type a message.");
    });
  } else {
    speechRecognition = new SpeechRecognition();
    speechRecognition.lang = "en-US";
    speechRecognition.interimResults = false;
    speechRecognition.maxAlternatives = 1;

    speechRecognition.addEventListener("start", () => setListening(true));
    speechRecognition.addEventListener("end", () => {
      setListening(false);
      const shouldSubmit = submitVoiceOnEnd && voiceTranscriptReady && fridayInput && fridayInput.value.trim();
      submitVoiceOnEnd = false;
      voiceTranscriptReady = false;
      if (shouldSubmit && fridayForm) {
        fridayForm.requestSubmit();
      } else if (fridayStatus) {
        fridayStatus.textContent = "No speech was recognized. Try again or type your question.";
      }
    });
    speechRecognition.addEventListener("result", (event) => {
      const transcript = event.results[0][0].transcript.trim();
      if (!fridayInput || !transcript) return;
      fridayInput.value = transcript;
      voiceTranscriptReady = true;
      if (fridayStatus) fridayStatus.textContent = `I heard: “${transcript}”. FRIDAY is preparing a demo reply.`;
    });
    speechRecognition.addEventListener("error", (event) => {
      submitVoiceOnEnd = false;
      voiceTranscriptReady = false;
      setListening(false);
      const explanation = event.error === "not-allowed"
        ? "Microphone permission was denied. You can still type a message."
        : "Voice input stopped before a transcript was ready. Please try again or type your message.";
      showNotice(explanation);
      if (fridayStatus) fridayStatus.textContent = explanation;
    });

    voiceInputButton.addEventListener("click", () => {
      try {
        if (voiceInputButton.getAttribute("aria-pressed") === "true") {
          speechRecognition.stop();
        } else {
          submitVoiceOnEnd = true;
          voiceTranscriptReady = false;
          if (fridayStatus) fridayStatus.textContent = "Listening once. Ask a basic scam-safety question.";
          speechRecognition.start();
        }
      } catch (error) {
        submitVoiceOnEnd = false;
        voiceTranscriptReady = false;
        console.error("Could not start browser speech recognition.", error);
        showNotice("Voice input could not start. Check microphone permission or try typing instead.");
      }
    });
  }
}

function appendChatMessage(message, role) {
  const chatBody = document.querySelector(".chat-body");
  if (!chatBody) return;

  const messageElement = document.createElement("div");
  messageElement.className = `chat-message ${role}-message`;

  if (role === "assistant") {
    const avatar = document.createElement("span");
    avatar.className = "message-avatar";
    avatar.textContent = "F";
    messageElement.append(avatar);
  }

  const text = document.createElement("p");
  text.textContent = message;
  messageElement.append(text);

  const notice = chatBody.querySelector(".chat-notice");
  chatBody.insertBefore(messageElement, notice || null);
  messageElement.scrollIntoView({ behavior: "smooth", block: "nearest" });
}

const preferredVoiceName = /\b(david|guy|mark|james|alex|daniel|george|matthew|thomas|john)\b/i;
let pendingSpeechReply = "";
let speechVoiceTimeout;

function speechVoiceKey(voice) {
  return voice.voiceURI || `${voice.name}::${voice.lang}`;
}

function getPreferredSpeechVoice(voices) {
  const englishVoices = voices.filter((voice) => voice.lang.toLowerCase().startsWith("en"));
  const candidates = englishVoices.length ? englishVoices : voices;
  return candidates.find((voice) => preferredVoiceName.test(voice.name)) || candidates[0] || null;
}

function populateSpeechVoices() {
  if (!speechVoiceSelect) return;
  if (!("speechSynthesis" in window)) {
    speechVoiceSelect.replaceChildren(new Option("Speech unavailable", ""));
    speechVoiceSelect.disabled = true;
    return;
  }

  const voices = window.speechSynthesis.getVoices();
  if (!voices.length) {
    speechVoiceSelect.replaceChildren(new Option("Loading browser voices...", ""));
    speechVoiceSelect.disabled = true;
    return;
  }

  const englishVoices = voices.filter((voice) => voice.lang.toLowerCase().startsWith("en"));
  const candidates = englishVoices.length ? englishVoices : voices;
  const preferred = getPreferredSpeechVoice(candidates);
  const currentKey = speechVoiceSelect.value;
  const selectedKey = speechVoiceSelect.dataset.userSelected === "true"
    ? currentKey
    : speechVoiceKey(preferred);
  const orderedVoices = [preferred, ...candidates.filter((voice) => speechVoiceKey(voice) !== speechVoiceKey(preferred))];

  speechVoiceSelect.replaceChildren();
  orderedVoices.forEach((voice) => {
    const option = document.createElement("option");
    option.value = speechVoiceKey(voice);
    option.textContent = `${voice.name} (${voice.lang})`;
    speechVoiceSelect.append(option);
  });

  speechVoiceSelect.value = orderedVoices.some((voice) => speechVoiceKey(voice) === selectedKey)
    ? selectedKey
    : speechVoiceKey(preferred);
  speechVoiceSelect.disabled = false;
}

function speakWithAvailableVoice(message, voices) {
  const utterance = new SpeechSynthesisUtterance(message);
  const selectedVoice = voices.find((voice) => speechVoiceKey(voice) === speechVoiceSelect?.value);
  utterance.voice = selectedVoice || getPreferredSpeechVoice(voices);
  utterance.rate = 1;
  utterance.pitch = 0.96;
  utterance.onerror = (event) => {
    if (event.error === "canceled" || event.error === "interrupted") return;
    console.error("Could not speak FRIDAY's reply.", event.error);
    showNotice("FRIDAY's text reply is ready, but your selected browser voice could not speak it.");
  };
  window.speechSynthesis.cancel();
  window.speechSynthesis.speak(utterance);
}

function handleSpeechVoicesChanged() {
  populateSpeechVoices();
  const voices = window.speechSynthesis.getVoices();
  if (!pendingSpeechReply || !voices.length) return;

  window.clearTimeout(speechVoiceTimeout);
  speechVoiceTimeout = undefined;
  const message = pendingSpeechReply;
  pendingSpeechReply = "";
  speakWithAvailableVoice(message, voices);
}

if (speechVoiceSelect) {
  speechVoiceSelect.addEventListener("change", () => {
    speechVoiceSelect.dataset.userSelected = "true";
  });
}

if ("speechSynthesis" in window) {
  window.speechSynthesis.addEventListener("voiceschanged", handleSpeechVoicesChanged);
  populateSpeechVoices();
} else {
  populateSpeechVoices();
}

function speakReply(message) {
  if (!speechToggle || speechToggle.getAttribute("aria-pressed") !== "true") return;
  if (!("speechSynthesis" in window) || typeof window.SpeechSynthesisUtterance !== "function") {
    showNotice("Spoken replies are not available in this browser. FRIDAY's text reply is still shown.");
    return;
  }

  const voices = window.speechSynthesis.getVoices();
  if (voices.length) {
    speakWithAvailableVoice(message, voices);
    return;
  }

  pendingSpeechReply = message;
  if (fridayStatus) fridayStatus.textContent = "Your reply is ready. I’m waiting for your browser’s voice list to load.";
  if (!speechVoiceTimeout) {
    speechVoiceTimeout = window.setTimeout(() => {
      speechVoiceTimeout = undefined;
      if (!pendingSpeechReply) return;
      pendingSpeechReply = "";
      const explanation = "Your text reply is ready, but this browser hasn’t made any voices available yet.";
      if (fridayStatus) fridayStatus.textContent = explanation;
      showNotice(explanation);
    }, 2500);
  }
}

if (speechToggle) {
  speechToggle.addEventListener("click", () => {
    const isEnabled = speechToggle.getAttribute("aria-pressed") === "true";
    speechToggle.setAttribute("aria-pressed", String(!isEnabled));
    speechToggle.querySelector("span").textContent = `Voice replies ${isEnabled ? "off" : "on"}`;
    if (isEnabled && "speechSynthesis" in window) window.speechSynthesis.cancel();
  });
}

let fridayDemoTasks = [];

function getDemoCommandReply(question) {
  const addTaskMatch = question.match(/^(?:add(?:\s+task)?|add reminder|remind me to|remember to|put on my (?:task|to-?do) list)\s*[:,-]?\s+(.+)$/i);
  if (addTaskMatch) {
    const taskName = addTaskMatch[1].trim().replace(/[.!?]+$/, "");
    if (!taskName) return "Tell me what you’d like on the list, like “add task: finish my Java practical.”";
    const existingTask = fridayDemoTasks.find((task) => task.name.toLowerCase() === taskName.toLowerCase());
    if (existingTask) return `I’ve already got “${existingTask.name}” on our demo list. Want to add something else?`;

    fridayDemoTasks.push({ name: taskName, done: false });
    return `Done—I added “${taskName}” to our temporary task list. It stays in this tab, and I haven’t set a real reminder or calendar event. Say “show my tasks” to see it.`;
  }

  const asksForTasks = /\b(show|list|display)\b.*\b(tasks|to-?dos|list)\b/.test(question.toLowerCase()) ||
    /\bwhat(?:'s| is) on my (?:task|to-?do)? ?list\b/i.test(question) ||
    /\bwhat are my tasks\b/i.test(question);
  if (asksForTasks) {
    if (!fridayDemoTasks.length) return "Your temporary list is empty. Want to try “add task: finish my Java practical”?";
    const taskSummary = fridayDemoTasks
      .map((task, index) => `${index + 1}. ${task.name} — ${task.done ? "done" : "to do"}`)
      .join("; ");
    return `Here’s what we have in this tab: ${taskSummary}. This demo list clears when you reload the page.`;
  }

  const markedDoneMatch = question.match(/^mark\s+(?:task\s+)?(.+?)\s+(?:as\s+)?done[.!?]*$/i);
  const completedMatch = question.match(/^(?:complete|finish|done with)\s+(?:task\s+)?(.+?)[.!?]*$/i);
  const taskToComplete = (markedDoneMatch && markedDoneMatch[1]) || (completedMatch && completedMatch[1]);
  if (taskToComplete) {
    const target = taskToComplete.trim().toLowerCase();
    const matchingTask = fridayDemoTasks.find((task) =>
      task.name.toLowerCase().includes(target) || target.includes(task.name.toLowerCase())
    );
    if (!matchingTask) return "I can’t find that on our temporary list yet. Say “show my tasks” and we’ll check it together.";
    if (matchingTask.done) return `“${matchingTask.name}” is already marked done. Nice work!`;
    matchingTask.done = true;
    return `Nice work—I marked “${matchingTask.name}” done on our demo list.`;
  }

  return null;
}

function getDemoDayPlanReply() {
  const pendingTasks = fridayDemoTasks.filter((task) => !task.done);
  if (!pendingTasks.length) {
    return "Absolutely—let’s make today feel more manageable. Jot down everything on your mind, then choose one must-do, one useful task, and one small win. Give the must-do a focused block, with a proper break after it. If you share your tasks and fixed commitments, I can help you shape a realistic schedule.";
  }

  const taskList = pendingTasks.map((task) => task.name).join("; ");
  return `Let’s make a realistic plan. I see these tasks in our demo list: ${taskList}. Pick the one with the nearest deadline for your first focus block, then choose one smaller task and leave room for a break. Tell me any fixed commitments and I can help order them.`;
}

function getLocalDemoReply(question) {
  const text = question.toLowerCase();
  const answers = [
    {
      match: /\b(suicid|kill myself|hurt myself|self[- ]harm)\b/,
      reply: "I’m really sorry you’re facing something this heavy. If you might hurt yourself or you’re in immediate danger, please contact your local emergency service and reach out to someone you trust right now. If you can, stay with another person. You deserve real support."
    },
    {
      match: /\b(stressed|overwhelmed|anxious|worried|sad|feeling down|lonely|frustrated|exhausted|burned out)\b/,
      reply: "I’m sorry it’s feeling like a lot right now. You don’t have to solve everything at once. Want to tell me what’s weighing on you most, or should we find one small thing that could make the next hour easier?"
    },
    {
      match: /^(hi|hello|hey|good morning|good afternoon|good evening)(\s+friday)?[!. ]*$/,
      reply: "Hey! Good to hear from you. What’s on your mind today—planning your day, working through a study question, or checking something that feels off online?"
    },
    {
      match: /\b(how are you|how're you|how do you do|what's up|whats up)\b/,
      reply: "Hey, I’m here and ready to help. Thanks for asking! How are you doing today?"
    },
    {
      match: /\b(manage my day|plan my day|organize my day|organise my day|what should i do today|daily plan|schedule my day|make a schedule|create a schedule|manage my time|plan my tasks|plan my week)\b/,
      reply: getDemoDayPlanReply()
    },
    {
      match: /\b(jvm|jre|jdk|bytecode)\b/,
      reply: "In Java, the JVM runs compiled bytecode. “JRE” commonly means the runtime pieces (the JVM and libraries), while the JDK adds the compiler and developer tools. Modern Java distributions package these pieces differently, but that’s the basic distinction. Want a tiny example?"
    },
    {
      match: /\b(object[- ]oriented programming|oop|inheritance|polymorphism|encapsulation|abstraction)\b/,
      reply: "In object-oriented programming, code is organized around objects that combine data with behavior. Encapsulation, abstraction, inheritance, and polymorphism are common core ideas. They’re tools, not rules to force everywhere—share your Java example and I’ll help choose what fits."
    },
    {
      match: /\b(primary key|foreign key|candidate key)\b/,
      reply: "A primary key uniquely identifies each row in a table. A foreign key refers to a key in another (or the same) table, linking rows and helping enforce relationships. If you share your tables, we can choose the keys together."
    },
    {
      match: /\b(1nf|2nf|3nf|first normal form|second normal form|third normal form|normalization|normalisation)\b/,
      reply: "Normalization organizes tables to reduce repeated data and update problems. In the usual overview: 1NF keeps values atomic; 2NF removes partial dependencies on part of a composite key; 3NF removes transitive dependencies on a key. The right explanation depends on the table and key—want to work through one?"
    },
    {
      match: /\b(atomicity|consistency|isolation|durability|acid properties)\b/,
      reply: "ACID describes transaction goals: Atomicity (all or nothing), Consistency (preserve rules), Isolation (concurrent work behaves safely), and Durability (committed changes persist). Want an example using a bank transfer?"
    },
    {
      match: /\b(inner join|left join|right join|sql join|joins)\b/,
      reply: "A SQL JOIN combines rows from related tables. INNER JOIN keeps matching pairs; LEFT JOIN keeps every left-table row and fills unmatched right-side columns with NULL. If you share your table names and expected output, I can help write the query."
    },
    {
      match: /\b(what is uml|uml diagram|use case diagram|class diagram|sequence diagram)\b/,
      reply: "UML is a visual notation for describing software structure and behavior. A class diagram shows classes and relationships; a use-case diagram shows actors and goals; a sequence diagram shows interactions over time. Tell me which diagram your assignment asks for and we can sketch it."
    },
    {
      match: /\b(what is oosd|oosd)\b/,
      reply: "If OOSD means Object-Oriented System Design in your course, it’s the process of turning requirements into a design built from collaborating objects. A practical start is: list use cases, identify candidate classes, assign responsibilities, then show relationships in UML. Course terminology can vary, so share your brief if you want me to match it."
    },
    {
      match: /\b(java|javac|javafx|java code|java project)\b/,
      reply: "Sure, let’s work through your Java practical together. Tell me the assignment or paste the code and error, and we’ll break it into small steps: what it should do, how to write it, and how to test it. What are you building or stuck on?"
    },
    {
      match: /\b(dbms|database|sql|normalization|normalisation|foreign key|primary key|transaction|database schema)\b/,
      reply: "Happy to help with DBMS. We can work through SQL, tables and keys, joins, normalization, or transactions—and test the idea with a small example. What’s the question or project you’re working on?"
    },
    {
      match: /\b(object[- ]oriented (?:system|software)? design|object oriented software development|uml|class diagram)\b/,
      reply: "Let’s take the design one piece at a time. If OOSD in your course means Object-Oriented System Design, we can start with the requirements, identify the main classes and their responsibilities, then map their relationships in a simple UML sketch. Share the assignment prompt and I’ll help you plan it."
    },
    {
      match: /\b(study|studying|assignment|exam|practical|project|homework|focus|procrastinat)\b/,
      reply: "We can make this feel less daunting. What’s the subject and what do you need to finish? I can help turn it into a few small steps, then we can tackle the first one together."
    },
    {
      match: /\b(improve myself|how can i improve|how should i improve|improve my skills|improve my studies|personal growth|grow as|build a habit|start a habit|be more productive|work on myself|reach my goal|my goals)\b/,
      reply: "A good way to grow is to pick one thing you care about and make the next step small enough to do today. What would you like to improve? We can turn it into a simple, realistic plan and check what might get in the way."
    },
    {
      match: /\b(code|codes|otp|passcode|password|pin|one[- ]time)\b/,
      reply: "Good question—please don’t share a password, PIN, or one-time code with someone who contacts you unexpectedly. A real bank or support agent should not need your password or login code. Check with the organization through its official app, website, or a number you already trust."
    },
    {
      match: /\b(remote access|remote control|screen share|anydesk|teamviewer)\b/,
      reply: "I’d be careful here: don’t install remote-access software or share your screen because of an unexpected call or message. End the contact and reach the organization through its official app or phone number. If you already granted access, disconnect the device and contact trusted technical support."
    },
    {
      match: /\b(qr|qr code)\b/,
      reply: "A QR code can hide an unfamiliar link, so it’s worth checking first. Look at the destination domain before opening it, and don’t enter payment details or passwords if the address looks odd. You can always open the service’s official app or website yourself."
    },
    {
      match: /\b(link|url|website|web site|domain|click)\b/,
      reply: "Good instinct to check first. I wouldn’t open a link that feels suspicious. Look closely at the exact domain, then visit the organization by typing its known address or using its official app. Don’t enter a password from an unexpected link."
    },
    {
      match: /\b(email|phishing|attachment|sender|invoice)\b/,
      reply: "A few things can help: check the full sender address, be wary of unexpected attachments or links, and verify unusual requests using a separate contact method you trust. Don’t reply with passwords or codes. If it still feels off, reporting or deleting it is reasonable."
    },
    {
      match: /\b(payment|money|transfer|bank|crypto|cryptocurrency|gift card|wire|cash app)\b/,
      reply: "Before sending money, take a breath and verify the request with the recipient using contact details you already trust. Pressure to pay with gift cards, crypto, or a wire transfer is a warning sign. If you’ve already paid, contact your bank or payment provider as soon as you can."
    },
    {
      match: /\b(call|caller|phone|voicemail|support agent|police|government|tax)\b/,
      reply: "It’s okay to pause or hang up. Unexpected callers can pretend to be a bank, company, or government office. Don’t share codes, passwords, or payment details; call the organization back using the number on its official app, website, or card."
    },
    {
      match: /\b(message|text|sms|whatsapp|telegram|scam|suspicious|urgent)\b/,
      reply: "You’re right to be cautious. Urgency, threats, surprise prizes, unusual payment requests, or links asking for private details can be warning signs. Check with the sender through a separate channel you already trust, rather than using details in the message."
    },
    {
      match: /\b(account|identity|personal information|private information|verify me)\b/,
      reply: "I’d avoid sending identity documents, passwords, or verification codes in response to an unexpected request. Open the service’s official app or type its known address yourself to check whether anything really needs your attention."
    },
    {
      match: /^(hi|hello|hey|good morning|good afternoon|good evening)(\s+friday)?[!. ]*$/,
      reply: "Hey! Good to hear from you. What’s on your mind today—planning your day, working through a study question, or checking something that feels off online?"
    }
  ];

  const answer = answers.find((item) => item.match.test(text));
  return answer
    ? answer.reply
    : "I might not have a ready-made answer for that yet, but I’m happy to help you think it through. I can chat about planning your day, study support, Java, DBMS, and basic online safety. Tell me a little more and we’ll take it one step at a time. I’m still a limited local demo, not a live AI.";
}

async function respondToQuestion(message) {
  const fridayApiEndpoint = document.body.dataset.fridayApi.trim();
  if (!fridayApiEndpoint) {
    appendChatMessage(message, "user");
    const reply = getDemoCommandReply(message) || getLocalDemoReply(message);
    appendChatMessage(reply, "assistant");
    fridayInput.value = "";
    if (fridayStatus) fridayStatus.textContent = "FRIDAY replied using local demo guidance. No AI model was called.";
    speakReply(reply);
    return;
  }

  let apiUrl;
  try {
    apiUrl = new URL(fridayApiEndpoint, window.location.href);
  } catch (error) {
    console.error("FRIDAY API endpoint is not a valid URL.", error);
    const explanation = "FRIDAY's API address is invalid. Check the configured endpoint and try again.";
    showNotice(explanation);
    if (fridayStatus) fridayStatus.textContent = explanation;
    return;
  }

  if (apiUrl.origin !== window.location.origin) {
    const explanation = "FRIDAY only accepts a same-origin API endpoint in this frontend.";
    showNotice(explanation);
    if (fridayStatus) fridayStatus.textContent = explanation;
    return;
  }

  fridayInput.disabled = true;
  if (fridayStatus) fridayStatus.textContent = "FRIDAY is preparing a response...";

  try {
    const response = await fetch(apiUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message })
    });

    if (!response.ok) throw new Error(`FRIDAY API returned HTTP ${response.status}.`);
    const result = await response.json();
    if (typeof result.reply !== "string" || !result.reply.trim()) {
      throw new Error("FRIDAY API response must contain a non-empty reply.");
    }

    appendChatMessage(message, "user");
    appendChatMessage(result.reply, "assistant");
    fridayInput.value = "";
    if (fridayStatus) fridayStatus.textContent = "Response received from the connected FRIDAY service.";
    speakReply(result.reply);
  } catch (error) {
    console.error("FRIDAY request failed.", error);
    const explanation = "FRIDAY could not get a response from its AI service. Your message remains in the input.";
    showNotice(explanation);
    if (fridayStatus) fridayStatus.textContent = explanation;
  } finally {
    fridayInput.disabled = false;
    fridayInput.focus();
  }
}

if (fridayForm && fridayInput) {
  fridayForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const message = fridayInput.value.trim();

    if (!message) {
      showNotice("Type or dictate a question first.");
      return;
    }

    void respondToQuestion(message);
  });
}

const navigationLinks = document.querySelectorAll('.primary-navigation a[href^="#"]');
const observedSections = Array.from(navigationLinks)
  .map((link) => document.querySelector(link.getAttribute("href")))
  .filter((section) => section instanceof HTMLElement);

if ("IntersectionObserver" in window && observedSections.length) {
  const sectionObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      navigationLinks.forEach((link) => {
        const isCurrentSection = link.getAttribute("href") === `#${entry.target.id}`;
        link.classList.toggle("is-active", isCurrentSection);
        if (isCurrentSection) link.setAttribute("aria-current", "location");
        else link.removeAttribute("aria-current");
      });
    });
  }, { rootMargin: "-30% 0px -60% 0px" });

  observedSections.forEach((section) => sectionObserver.observe(section));
}

if ("IntersectionObserver" in window && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
  const revealItems = document.querySelectorAll(".overview-card, .tool-card, .chat-preview, .activity-panel, .about-inner");
  const revealObserver = new IntersectionObserver((entries, observer) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add("is-visible");
      observer.unobserve(entry.target);
    });
  }, { threshold: 0.12 });

  revealItems.forEach((item) => {
    item.classList.add("reveal-on-scroll");
    revealObserver.observe(item);
  });
}
