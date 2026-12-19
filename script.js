const form = document.getElementById("timer-form");
const hoursInput = document.getElementById("hours");
const minutesInput = document.getElementById("minutes");
const secondsInput = document.getElementById("seconds");
const timerList = document.getElementById("timer-list");
const emptyMessage = document.getElementById("empty-message");
const statusMessage = document.getElementById("status-message");

let nextTimerId = 1;
const timers = new Map();

function formatTime(totalSeconds) {
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  return [hours, minutes, seconds]
    .map((part) => String(part).padStart(2, "0"))
    .join(" : ");
}

function updateEmptyState() {
  emptyMessage.hidden = timers.size > 0;
}

function playAlert() {
  // Web Audio API avoids external sound files and works after the user's click.
  try {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;

    const audioContext = new AudioContextClass();
    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();

    oscillator.type = "sine";
    oscillator.frequency.setValueAtTime(880, audioContext.currentTime);
    oscillator.frequency.setValueAtTime(660, audioContext.currentTime + 0.22);
    oscillator.frequency.setValueAtTime(880, audioContext.currentTime + 0.44);

    gain.gain.setValueAtTime(0.0001, audioContext.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.18, audioContext.currentTime + 0.03);
    gain.gain.setValueAtTime(0.18, audioContext.currentTime + 0.55);
    gain.gain.exponentialRampToValueAtTime(0.0001, audioContext.currentTime + 0.8);

    oscillator.connect(gain);
    gain.connect(audioContext.destination);
    oscillator.start();
    oscillator.stop(audioContext.currentTime + 0.82);
    oscillator.addEventListener("ended", () => audioContext.close());
  } catch (error) {
    console.warn("The timer alert could not be played:", error);
  }
}

function createTimerCard(timer) {
  const card = document.createElement("article");
  card.className = "timer-card";
  card.dataset.timerId = timer.id;

  const label = document.createElement("span");
  label.className = "card-label";
  label.textContent = "Time Left :";

  const timeValue = document.createElement("span");
  timeValue.className = "time-value";
  timeValue.textContent = formatTime(timer.remaining);

  const stopButton = document.createElement("button");
  stopButton.className = "button button-bright";
  stopButton.type = "button";
  stopButton.textContent = "Delete";
  stopButton.setAttribute("aria-label", "Stop timer " + timer.id);
  stopButton.addEventListener("click", () => removeTimer(timer.id));

  card.append(label, timeValue, stopButton);
  timerList.append(card);

  timer.element = card;
  timer.timeElement = timeValue;
}

function renderEndedTimer(timer) {
  const card = timer.element;
  card.classList.add("is-ended");
  card.replaceChildren();

  const banner = document.createElement("div");
  banner.className = "timer-ended-banner";

  const message = document.createElement("strong");
  message.textContent = "Timer Is Up !";

  const stopButton = document.createElement("button");
  stopButton.className = "button";
  stopButton.type = "button";
  stopButton.textContent = "Stop";
  stopButton.setAttribute("aria-label", "Dismiss completed timer " + timer.id);
  stopButton.addEventListener("click", () => removeTimer(timer.id));

  banner.append(message, stopButton);

  const bottom = document.createElement("div");
  bottom.className = "timer-card-bottom";

  const label = document.createElement("span");
  label.className = "card-label";
  label.textContent = "Time Left :";

  const timeValue = document.createElement("span");
  timeValue.className = "time-value";
  timeValue.textContent = "00 : 00 : 00";

  bottom.append(label, timeValue);
  card.append(banner, bottom);
}

function finishTimer(timer) {
  clearInterval(timer.intervalId);
  timer.intervalId = null;
  timer.remaining = 0;
  timer.ended = true;
  renderEndedTimer(timer);
  statusMessage.textContent = "Timer " + timer.id + " has ended.";
  playAlert();
}

function tickTimer(timer) {
  if (timer.remaining > 0) {
    timer.remaining -= 1;
  }

  if (timer.remaining <= 0) {
    finishTimer(timer);
    return;
  }

  timer.timeElement.textContent = formatTime(timer.remaining);
}

function removeTimer(id) {
  const timer = timers.get(id);
  if (!timer) return;

  if (timer.intervalId !== null) {
    clearInterval(timer.intervalId);
  }

  timer.element.remove();
  timers.delete(id);
  updateEmptyState();
  statusMessage.textContent = "Timer " + id + " stopped.";
}

function readDuration() {
  const values = [
    { input: hoursInput, max: 99, name: "hours" },
    { input: minutesInput, max: 59, name: "minutes" },
    { input: secondsInput, max: 59, name: "seconds" }
  ];

  for (const item of values) {
    const raw = item.input.value.trim();
    if (raw === "" || !Number.isInteger(Number(raw)) ||
        Number(raw) < 0 || Number(raw) > item.max) {
      item.input.setCustomValidity(
        "Enter " + item.name + " from 0 to " + item.max + "."
      );
      item.input.reportValidity();
      item.input.setCustomValidity("");
      item.input.focus();
      return null;
    }
  }

  const hours = Number(hoursInput.value);
  const minutes = Number(minutesInput.value);
  const seconds = Number(secondsInput.value);
  const total = hours * 3600 + minutes * 60 + seconds;

  if (total === 0) {
    secondsInput.setCustomValidity("Please enter a time greater than zero.");
    secondsInput.reportValidity();
    secondsInput.setCustomValidity("");
    secondsInput.focus();
    return null;
  }

  return total;
}

form.addEventListener("submit", (event) => {
  event.preventDefault();

  const duration = readDuration();
  if (duration === null) return;

  const timer = {
    id: nextTimerId++,
    remaining: duration,
    intervalId: null,
    ended: false,
    element: null,
    timeElement: null
  };

  timers.set(timer.id, timer);
  createTimerCard(timer);
  updateEmptyState();
  statusMessage.textContent = "Timer started for " + formatTime(duration) + ".";

  timer.intervalId = window.setInterval(() => tickTimer(timer), 1000);

  hoursInput.value = "0";
  minutesInput.value = "0";
  secondsInput.value = "0";
});

// Keep values within the displayed ranges and make keyboard entry convenient.
[hoursInput, minutesInput, secondsInput].forEach((input) => {
  input.addEventListener("input", () => {
    input.value = input.value.replace(/[^\d]/g, "");
  });
});

updateEmptyState();
