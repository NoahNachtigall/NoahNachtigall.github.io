const root = document.documentElement;
const themeSelect = document.querySelector("#theme-select");

function setTheme(theme) {
  const allowedThemes = ["dark", "light", "matrix"];
  const selectedTheme = allowedThemes.includes(theme) ? theme : "dark";
  root.dataset.theme = selectedTheme;
  themeSelect.value = selectedTheme;
  try {
    localStorage.setItem("noah-portfolio-theme", selectedTheme);
  } catch {
    // Theme changes still work when browser storage is unavailable.
  }
}

let savedTheme = "dark";
try {
  savedTheme = localStorage.getItem("noah-portfolio-theme") || "dark";
} catch {
  // Use the default theme when browser storage is unavailable.
}
setTheme(savedTheme);

themeSelect.addEventListener("change", (event) => {
  setTheme(event.currentTarget.value);
});

const projectFilters = document.querySelectorAll(".filter-pill");
const projectCards = document.querySelectorAll(".project-card");

projectFilters.forEach((button) => {
  button.addEventListener("click", () => {
    const filter = button.dataset.filter;
    projectFilters.forEach((pill) => {
      const active = pill === button;
      pill.classList.toggle("is-active", active);
      pill.setAttribute("aria-pressed", String(active));
    });
    projectCards.forEach((card) => {
      const matches = filter === "all" || card.dataset.categories.split(" ").includes(filter);
      const version = Number(card.dataset.filterVersion || 0) + 1;
      card.dataset.filterVersion = version;
      card.classList.add("is-hiding");
      if (matches) {
        card.hidden = false;
        window.requestAnimationFrame(() => {
          if (Number(card.dataset.filterVersion) === version) card.classList.remove("is-hiding");
        });
      } else {
        window.setTimeout(() => {
          if (Number(card.dataset.filterVersion) === version) card.hidden = true;
        }, 180);
      }
    });
  });
});

const gameBoard = document.querySelector("#game-board");
const gameStatus = document.querySelector("#game-status");
const winningLines = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8],
  [0, 3, 6], [1, 4, 7], [2, 5, 8],
  [0, 4, 8], [2, 4, 6]
];
let game = Array(9).fill("");
let gameOver = false;
let computerThinking = false;
let computerTimer = null;

function getWinner(board) {
  for (const [a, b, c] of winningLines) {
    if (board[a] && board[a] === board[b] && board[a] === board[c]) {
      return board[a];
    }
  }
  return board.every(Boolean) ? "draw" : null;
}

function minimax(board, isMaximizing, depth = 0) {
  const result = getWinner(board);
  if (result === "O") return 10 - depth;
  if (result === "X") return depth - 10;
  if (result === "draw") return 0;

  let bestScore = isMaximizing ? -Infinity : Infinity;
  for (let index = 0; index < board.length; index += 1) {
    if (board[index]) continue;
    board[index] = isMaximizing ? "O" : "X";
    const score = minimax(board, !isMaximizing, depth + 1);
    board[index] = "";
    bestScore = isMaximizing
      ? Math.max(score, bestScore)
      : Math.min(score, bestScore);
  }
  return bestScore;
}

function findBestMove(board) {
  let bestScore = -Infinity;
  let bestMove = -1;
  for (let index = 0; index < board.length; index += 1) {
    if (board[index]) continue;
    board[index] = "O";
    const score = minimax(board, false, 1);
    board[index] = "";
    if (score > bestScore) {
      bestScore = score;
      bestMove = index;
    }
  }
  return bestMove;
}

function renderGame() {
  gameBoard.replaceChildren();
  game.forEach((mark, index) => {
    const cell = document.createElement("button");
    cell.className = `game-cell${mark === "O" ? " mark-o" : ""}`;
    cell.type = "button";
    cell.textContent = mark;
    cell.disabled = Boolean(mark) || gameOver || computerThinking;
    cell.setAttribute("aria-label", mark ? `Square ${index + 1}: ${mark}` : `Square ${index + 1}, empty`);
    cell.addEventListener("click", () => makePlayerMove(index));
    gameBoard.append(cell);
  });
}

function finishGame() {
  const winner = getWinner(game);
  if (!winner) return false;
  gameOver = true;
  gameStatus.textContent = winner === "draw"
    ? "A draw — nice game."
    : winner === "X" ? "You won — impressive!" : "The algorithm wins this round.";
  return true;
}

function makePlayerMove(index) {
  if (game[index] || gameOver || computerThinking) return;
  game[index] = "X";
  if (finishGame()) {
    renderGame();
    return;
  }
  computerThinking = true;
  gameStatus.textContent = "The algorithm is thinking…";
  renderGame();
  computerTimer = window.setTimeout(() => {
    computerTimer = null;
    const move = findBestMove(game);
    if (move !== -1) game[move] = "O";
    computerThinking = false;
    if (!finishGame()) gameStatus.textContent = "Your turn — choose a square.";
    renderGame();
  }, 320);
}

function resetGame() {
  if (computerTimer !== null) {
    window.clearTimeout(computerTimer);
    computerTimer = null;
  }
  game = Array(9).fill("");
  gameOver = false;
  computerThinking = false;
  gameStatus.textContent = "Your turn — choose a square.";
  renderGame();
}

document.querySelector("#reset-game").addEventListener("click", resetGame);
renderGame();

const sortChart = document.querySelector("#sort-chart");
const sortReadout = document.querySelector("#sort-readout");
const shuffleButton = document.querySelector("#shuffle-sort");
const sortButton = document.querySelector("#start-sort");
const algorithmSelect = document.querySelector("#sort-algorithm");
const speedSlider = document.querySelector("#sort-speed");
const speedLabel = document.querySelector("#sort-speed-label");
const sortInfo = document.querySelector("#sort-info");
const sortComparisonCount = document.querySelector("#sort-comparison-count");
const sortCount = 28;
const algorithmInfo = {
  bubble: ["Bubble Sort", "O(n²)"],
  selection: ["Selection Sort", "O(n²)"],
  insertion: ["Insertion Sort", "O(n²)"],
  quick: ["Quick Sort", "O(n log n) average"]
};
let values = [];
let sorting = false;
let comparisons = 0;
let swaps = 0;

function renderSortChart(comparing = [], sorted = false) {
  sortChart.replaceChildren();
  const fragment = document.createDocumentFragment();
  values.forEach((value, index) => {
    const bar = document.createElement("span");
    const classes = ["sort-bar"];
    if (comparing.includes(index)) classes.push("comparing");
    if (sorted) classes.push("ordered");
    bar.className = classes.join(" ");
    bar.style.height = `${Math.max(8, value)}%`;
    bar.setAttribute("aria-hidden", "true");
    fragment.append(bar);
  });
  sortChart.append(fragment);
}

function shuffleValues() {
  if (sorting) return;
  values = Array.from({ length: sortCount }, () => Math.floor(Math.random() * 85) + 12);
  renderSortChart();
  sortReadout.textContent = `${sortCount} values · shuffled`;
  comparisons = 0;
  swaps = 0;
  sortComparisonCount.textContent = "0 comparisons · 0 swaps";
}

function waitForFrame() {
  const delay = Math.round(28 - Number(speedSlider.value) * 0.22);
  return new Promise((resolve) => window.setTimeout(resolve, delay));
}

async function compareValues(left, right) {
  comparisons += 1;
  sortComparisonCount.textContent = `${comparisons} comparisons · ${swaps} swaps`;
  renderSortChart([left, right]);
  await waitForFrame();
  return values[left] - values[right];
}

async function swapValues(left, right) {
  if (left === right) return;
  [values[left], values[right]] = [values[right], values[left]];
  swaps += 1;
  sortComparisonCount.textContent = `${comparisons} comparisons · ${swaps} swaps`;
  renderSortChart([left, right]);
  await waitForFrame();
}

async function bubbleSort() {
  for (let end = values.length - 1; end > 0; end -= 1) {
    let swapped = false;
    for (let index = 0; index < end; index += 1) {
      if (await compareValues(index, index + 1) > 0) {
        await swapValues(index, index + 1);
        swapped = true;
      }
    }
    if (!swapped) break;
  }
}

async function selectionSort() {
  for (let start = 0; start < values.length - 1; start += 1) {
    let smallest = start;
    for (let index = start + 1; index < values.length; index += 1) {
      if (await compareValues(index, smallest) < 0) smallest = index;
    }
    await swapValues(start, smallest);
  }
}

async function insertionSort() {
  for (let index = 1; index < values.length; index += 1) {
    let cursor = index;
    while (cursor > 0 && await compareValues(cursor - 1, cursor) > 0) {
      await swapValues(cursor - 1, cursor);
      cursor -= 1;
    }
  }
}

async function quickSort(low, high) {
  if (low >= high) return;
  const pivot = values[high];
  let boundary = low;
  for (let index = low; index < high; index += 1) {
    if (await compareValues(index, high) < 0) {
      await swapValues(index, boundary);
      boundary += 1;
    }
  }
  await swapValues(boundary, high);
  await quickSort(low, boundary - 1);
  await quickSort(boundary + 1, high);
}

async function sortValues() {
  if (sorting) return;
  sorting = true;
  shuffleButton.disabled = true;
  sortButton.disabled = true;
  algorithmSelect.disabled = true;
  speedSlider.disabled = true;
  sortReadout.textContent = "Sorting…";
  comparisons = 0;
  swaps = 0;
  sortComparisonCount.textContent = "0 comparisons · 0 swaps";
  const sorters = {
    bubble: bubbleSort,
    selection: selectionSort,
    insertion: insertionSort,
    quick: () => quickSort(0, values.length - 1)
  };
  try {
    await sorters[algorithmSelect.value]();
    renderSortChart([], true);
    sortReadout.textContent = "Array sorted";
    sortComparisonCount.textContent = `${comparisons} comparisons · ${swaps} swaps`;
  } finally {
    sorting = false;
    shuffleButton.disabled = false;
    sortButton.disabled = false;
    algorithmSelect.disabled = false;
    speedSlider.disabled = false;
  }
}

function updateSortInfo() {
  const [name, complexity] = algorithmInfo[algorithmSelect.value];
  sortInfo.textContent = `${name} · ${complexity}`;
}

algorithmSelect.addEventListener("change", updateSortInfo);
speedSlider.addEventListener("input", () => {
  speedLabel.value = `${speedSlider.value}%`;
  speedLabel.textContent = `${speedSlider.value}%`;
});
shuffleButton.addEventListener("click", shuffleValues);
sortButton.addEventListener("click", sortValues);
updateSortInfo();
shuffleValues();

const digitCanvas = document.querySelector("#digit-canvas");
const digitContext = digitCanvas.getContext("2d", { willReadFrequently: true });
const canvasHint = document.querySelector("#canvas-help");
const digitResult = document.querySelector("#digit-result");
let drawing = false;
let previousPoint = null;

function resizeDigitCanvas() {
  const bounds = digitCanvas.getBoundingClientRect();
  const pixelRatio = window.devicePixelRatio || 1;
  digitCanvas.width = Math.round(bounds.width * pixelRatio);
  digitCanvas.height = Math.round(bounds.height * pixelRatio);
  digitContext.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
  digitContext.lineWidth = Math.max(9, bounds.width * 0.055);
  digitContext.lineCap = "round";
  digitContext.lineJoin = "round";
  digitContext.strokeStyle = getComputedStyle(root).getPropertyValue("--accent-color").trim();
  drawing = false;
  previousPoint = null;
  canvasHint.hidden = false;
  digitResult.textContent = "Draw a digit, then predict.";
}

function canvasPoint(event) {
  const bounds = digitCanvas.getBoundingClientRect();
  return { x: event.clientX - bounds.left, y: event.clientY - bounds.top };
}

digitCanvas.addEventListener("pointerdown", (event) => {
  event.preventDefault();
  drawing = true;
  digitCanvas.setPointerCapture(event.pointerId);
  previousPoint = canvasPoint(event);
  digitContext.strokeStyle = getComputedStyle(root).getPropertyValue("--accent-color").trim();
  digitContext.beginPath();
  digitContext.moveTo(previousPoint.x, previousPoint.y);
  digitContext.lineTo(previousPoint.x + 0.1, previousPoint.y + 0.1);
  digitContext.stroke();
  canvasHint.hidden = true;
});

digitCanvas.addEventListener("pointermove", (event) => {
  if (!drawing) return;
  event.preventDefault();
  const point = canvasPoint(event);
  const midpoint = {
    x: (previousPoint.x + point.x) / 2,
    y: (previousPoint.y + point.y) / 2
  };
  digitContext.beginPath();
  digitContext.moveTo(previousPoint.x, previousPoint.y);
  digitContext.quadraticCurveTo(previousPoint.x, previousPoint.y, midpoint.x, midpoint.y);
  digitContext.stroke();
  previousPoint = point;
});

function stopDrawing() {
  drawing = false;
  previousPoint = null;
  digitContext.closePath();
}

digitCanvas.addEventListener("pointerup", stopDrawing);
digitCanvas.addEventListener("pointercancel", stopDrawing);
window.addEventListener("resize", resizeDigitCanvas);
resizeDigitCanvas();

const digitTemplates = [
  ["01110", "10001", "10001", "10001", "10001", "10001", "01110"],
  ["00100", "01100", "00100", "00100", "00100", "00100", "01110"],
  ["01110", "10001", "00001", "00010", "00100", "01000", "11111"],
  ["11110", "00001", "00001", "01110", "00001", "00001", "11110"],
  ["00010", "00110", "01010", "10010", "11111", "00010", "00010"],
  ["11111", "10000", "10000", "11110", "00001", "00001", "11110"],
  ["01110", "10000", "10000", "11110", "10001", "10001", "01110"],
  ["11111", "00001", "00010", "00100", "00100", "00100", "00100"],
  ["01110", "10001", "10001", "01110", "10001", "10001", "01110"],
  ["01110", "10001", "10001", "01111", "00001", "00001", "01110"]
].map((rows) => rows.join(""));

function getDigitFeatures() {
  const { width, height } = digitCanvas;
  const pixels = digitContext.getImageData(0, 0, width, height).data;
  let left = width;
  let top = height;
  let right = 0;
  let bottom = 0;
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      if (pixels[(y * width + x) * 4 + 3] < 24) continue;
      left = Math.min(left, x);
      top = Math.min(top, y);
      right = Math.max(right, x);
      bottom = Math.max(bottom, y);
    }
  }
  if (right <= left || bottom <= top) return null;

  const padding = Math.max(right - left, bottom - top) * 0.08;
  left = Math.max(0, left - padding);
  top = Math.max(0, top - padding);
  right = Math.min(width, right + padding);
  bottom = Math.min(height, bottom + padding);
  const features = [];
  for (let row = 0; row < 7; row += 1) {
    for (let column = 0; column < 5; column += 1) {
      const x0 = Math.floor(left + (right - left) * column / 5);
      const x1 = Math.ceil(left + (right - left) * (column + 1) / 5);
      const y0 = Math.floor(top + (bottom - top) * row / 7);
      const y1 = Math.ceil(top + (bottom - top) * (row + 1) / 7);
      let ink = 0;
      let area = 0;
      for (let y = y0; y < y1; y += 1) {
        for (let x = x0; x < x1; x += 1) {
          area += 1;
          if (pixels[(y * width + x) * 4 + 3] >= 24) ink += 1;
        }
      }
      features.push(ink / Math.max(1, area) > 0.08 ? 1 : 0);
    }
  }
  return features;
}

function predictDigit() {
  const features = getDigitFeatures();
  if (!features) {
    digitResult.textContent = "Draw a digit first.";
    return;
  }
  const matches = digitTemplates.map((template, digit) => ({
    digit,
    distance: template.split("").reduce((sum, bit, index) => sum + (Number(bit) !== features[index] ? 1 : 0), 0)
  })).sort((a, b) => a.distance - b.distance);
  const confidence = Math.max(0, Math.round(100 * (1 - matches[0].distance / 35)));
  digitResult.textContent = `Best match: ${matches[0].digit} · ${confidence}% confidence`;
}

document.querySelector("#clear-canvas").addEventListener("click", () => {
  digitContext.clearRect(0, 0, digitCanvas.width, digitCanvas.height);
  canvasHint.hidden = false;
  digitResult.textContent = "Draw a digit, then predict.";
});
document.querySelector("#predict-digit").addEventListener("click", predictDigit);

const greenhouse = {
  temperature: 22.4,
  humidity: 52,
  soil: 29
};
const thresholdSlider = document.querySelector("#water-threshold");
const thresholdReading = document.querySelector("#threshold-reading");
const pumpStatus = document.querySelector("#pump-status");
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

function updateGreenhouse() {
  const threshold = Number(thresholdSlider.value);
  const watering = greenhouse.soil < threshold;
  thresholdReading.value = `${threshold}%`;
  thresholdReading.textContent = `${threshold}%`;
  document.querySelector("#temperature-reading").textContent = `${greenhouse.temperature.toFixed(1)}°C`;
  document.querySelector("#humidity-reading").textContent = `${Math.round(greenhouse.humidity)}%`;
  document.querySelector("#soil-reading").textContent = `${Math.round(greenhouse.soil)}%`;
  document.querySelector("#temperature-bar").style.width = `${clamp((greenhouse.temperature - 10) / 30 * 100, 0, 100)}%`;
  document.querySelector("#humidity-bar").style.width = `${greenhouse.humidity}%`;
  document.querySelector("#soil-bar").style.width = `${greenhouse.soil}%`;
  pumpStatus.classList.toggle("is-active", watering);
  document.querySelector("#pump-reading").textContent = watering ? "Pump watering" : "Pump idle";
}

thresholdSlider.addEventListener("input", updateGreenhouse);
window.setInterval(() => {
  greenhouse.temperature = clamp(greenhouse.temperature + (Math.random() - 0.5) * 0.7, 18, 30);
  greenhouse.humidity = clamp(greenhouse.humidity + (Math.random() - 0.5) * 3, 35, 75);
  greenhouse.soil = clamp(greenhouse.soil + (greenhouse.soil < Number(thresholdSlider.value) ? 3 : -0.6), 15, 80);
  updateGreenhouse();
}, 1800);
updateGreenhouse();

const inquiryForm = document.querySelector("#inquiry-form");
const formStatus = document.querySelector("#form-status");

inquiryForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const accessKey = inquiryForm.elements.access_key.value.trim();
  formStatus.classList.remove("is-error");
  if (!accessKey || accessKey === "YOUR_ACCESS_KEY_HERE") {
    formStatus.classList.add("is-error");
    formStatus.textContent = "Add your Web3Forms access key to enable submissions.";
    showToast(formStatus.textContent, "error");
    return;
  }

  const submitButton = inquiryForm.querySelector('button[type="submit"]');
  submitButton.disabled = true;
  formStatus.textContent = "Sending your inquiry…";
  try {
    const response = await fetch(inquiryForm.action, {
      method: "POST",
      body: new FormData(inquiryForm),
      headers: { Accept: "application/json" }
    });
    const result = await response.json();
    if (!response.ok || !result.success) {
      const message = result.message || (result.body && result.body.message) || result.error;
      throw new Error(message || `Request failed (${response.status}).`);
    }
    inquiryForm.reset();
    formStatus.textContent = "Thanks — your inquiry was sent.";
    showToast("Inquiry sent successfully.");
  } catch (error) {
    formStatus.classList.add("is-error");
    formStatus.textContent = `Unable to send inquiry: ${error.message}`;
    showToast(formStatus.textContent, "error");
  } finally {
    submitButton.disabled = false;
  }
});

const terminalOutput = document.querySelector("#terminal-output");
const terminalCommand = document.querySelector("#terminal-command");
const terminalAnnouncement = document.querySelector("#terminal-announcement");
const terminalButtons = document.querySelectorAll("[data-terminal-command]");
const terminalResponses = {
  whoami: ["whoami", "Noah — developer from Germany.\nBuilding practical software at 15."],
  stack: ["stack --list", "Python · C++\nMachine learning · Algorithms · IoT"],
  focus: ["current --focus", "Automate the boring.\nPrototype, measure, iterate."]
};
let terminalTimer = null;

terminalButtons.forEach((button) => {
  button.addEventListener("click", () => {
    const [command, response] = terminalResponses[button.dataset.terminalCommand];
    if (terminalTimer !== null) window.clearTimeout(terminalTimer);
    terminalButtons.forEach((pill) => {
      const active = pill === button;
      pill.classList.toggle("is-active", active);
      pill.setAttribute("aria-pressed", String(active));
    });
    terminalCommand.textContent = command;
    terminalOutput.textContent = "";
    terminalAnnouncement.textContent = "";
    let position = 0;
    function typeNext() {
      terminalOutput.textContent += response[position];
      position += 1;
      if (position < response.length) {
        terminalTimer = window.setTimeout(typeNext, 15);
      } else {
        terminalTimer = null;
        terminalAnnouncement.textContent = response;
      }
    }
    typeNext();
  });
});
terminalButtons[0].classList.add("is-active");
terminalButtons[0].setAttribute("aria-pressed", "true");
terminalButtons.forEach((button, index) => {
  if (index > 0) button.setAttribute("aria-pressed", "false");
});

const neuralCanvas = document.querySelector("#neural-canvas");
const neuralContext = neuralCanvas.getContext("2d");
const heroSection = document.querySelector(".hero");
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
let neuralWidth = 0;
let neuralHeight = 0;
let neuralNodes = [];
let neuralPointer = null;
let neuralFrame = null;

function resizeNeuralCanvas() {
  if (neuralFrame !== null) {
    window.cancelAnimationFrame(neuralFrame);
    neuralFrame = null;
  }
  const bounds = heroSection.getBoundingClientRect();
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  neuralWidth = bounds.width;
  neuralHeight = bounds.height;
  neuralCanvas.width = Math.round(neuralWidth * ratio);
  neuralCanvas.height = Math.round(neuralHeight * ratio);
  neuralContext.setTransform(ratio, 0, 0, ratio, 0, 0);
  const count = Math.min(64, Math.max(28, Math.round(neuralWidth * neuralHeight / 11000)));
  neuralNodes = Array.from({ length: count }, () => ({
    x: Math.random() * neuralWidth,
    y: Math.random() * neuralHeight,
    dx: (Math.random() - 0.5) * 0.28,
    dy: (Math.random() - 0.5) * 0.28
  }));
  drawNeuralNetwork();
}

function drawNeuralNetwork() {
  neuralContext.clearRect(0, 0, neuralWidth, neuralHeight);
  const accent = getComputedStyle(root).getPropertyValue("--accent-color").trim();
  neuralContext.fillStyle = accent;
  neuralContext.strokeStyle = accent;

  neuralNodes.forEach((node, index) => {
    if (!reducedMotion.matches) {
      node.x += node.dx;
      node.y += node.dy;
      if (node.x < 0 || node.x > neuralWidth) node.dx *= -1;
      if (node.y < 0 || node.y > neuralHeight) node.dy *= -1;
    }
    neuralNodes.slice(index + 1).forEach((other) => {
      const dx = node.x - other.x;
      const dy = node.y - other.y;
      const distance = Math.hypot(dx, dy);
      const nearPointer = neuralPointer && (
        Math.hypot(node.x - neuralPointer.x, node.y - neuralPointer.y) < 150 ||
        Math.hypot(other.x - neuralPointer.x, other.y - neuralPointer.y) < 150
      );
      const reach = nearPointer ? 150 : 90;
      if (distance >= reach) return;
      neuralContext.globalAlpha = (1 - distance / reach) * (nearPointer ? 0.28 : 0.12);
      neuralContext.lineWidth = 0.7;
      neuralContext.beginPath();
      neuralContext.moveTo(node.x, node.y);
      neuralContext.lineTo(other.x, other.y);
      neuralContext.stroke();
    });
    neuralContext.globalAlpha = neuralPointer &&
      Math.hypot(node.x - neuralPointer.x, node.y - neuralPointer.y) < 150 ? 0.65 : 0.35;
    neuralContext.beginPath();
    neuralContext.arc(node.x, node.y, 1.4, 0, Math.PI * 2);
    neuralContext.fill();
  });
  neuralContext.globalAlpha = 1;
  if (!reducedMotion.matches && document.visibilityState === "visible") {
    neuralFrame = window.requestAnimationFrame(drawNeuralNetwork);
  } else {
    neuralFrame = null;
  }
}

function startNeuralAnimation() {
  if (neuralFrame === null) drawNeuralNetwork();
}

heroSection.addEventListener("pointermove", (event) => {
  const bounds = heroSection.getBoundingClientRect();
  neuralPointer = { x: event.clientX - bounds.left, y: event.clientY - bounds.top };
  if (reducedMotion.matches) drawNeuralNetwork();
});
heroSection.addEventListener("pointerleave", () => {
  neuralPointer = null;
  if (reducedMotion.matches) drawNeuralNetwork();
});
window.addEventListener("resize", resizeNeuralCanvas);
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "hidden" && neuralFrame !== null) {
    window.cancelAnimationFrame(neuralFrame);
    neuralFrame = null;
  } else {
    startNeuralAnimation();
  }
});
reducedMotion.addEventListener("change", startNeuralAnimation);
resizeNeuralCanvas();

async function loadGithubStats() {
  const repoCount = document.querySelector("#repo-count");
  const latestPush = document.querySelector("#latest-push");
  const status = document.querySelector("#github-state");
  let liveCount = false;
  let livePush = false;
  try {
    const response = await fetch("https://api.github.com/users/NoahNachtigall", {
      headers: { Accept: "application/vnd.github+json" }
    });
    if (!response.ok) throw new Error(`GitHub returned ${response.status}`);
    const user = await response.json();
    if (Number.isFinite(user.public_repos)) {
      repoCount.textContent = String(user.public_repos);
      liveCount = true;
    }
  } catch {
    // Keep the curated fallback values when GitHub is unavailable.
  }
  try {
    const response = await fetch("https://api.github.com/users/NoahNachtigall/repos?sort=pushed&per_page=1", {
      headers: { Accept: "application/vnd.github+json" }
    });
    if (!response.ok) throw new Error(`GitHub returned ${response.status}`);
    const repos = await response.json();
    if (repos.length && repos[0].pushed_at) {
      const date = new Date(repos[0].pushed_at);
      if (!Number.isNaN(date.getTime())) {
        latestPush.textContent = new Intl.DateTimeFormat("en", {
          month: "short", day: "numeric", year: "numeric"
        }).format(date);
        livePush = true;
      }
    }
  } catch {
    // Keep the fallback date when the repository endpoint is rate-limited.
  }
  status.textContent = liveCount && livePush ? "Live GitHub data"
    : liveCount || livePush ? "Partial GitHub data" : "Curated fallback stats";
}

loadGithubStats();

const architectureData = {
  garden: {
    title: "Garden-house-water-system",
    summary: "A sensor-driven watering loop that brings a small greenhouse online.",
    flow: ["Humidity + soil sensors", "C++ microcontroller", "WiFi telemetry", "Pump + monitor"],
    takeaways: ["Read sensors on a regular interval and compare against a moisture threshold.", "Drive the pump only when soil conditions call for it.", "Send lightweight readings over WiFi for remote visibility."]
  },
  spam: {
    title: "spam-email-detection",
    summary: "A local text pipeline that scores messages and helps keep an inbox clear.",
    flow: ["Gmail message", "Token cleanup", "Weighted features", "Spam score", "Inbox action"],
    takeaways: ["Normalize text before extracting useful signals.", "Combine token weights into an explainable classification.", "Automate cleanup while keeping a human-readable decision."]
  },
  digits: {
    title: "0-9-digit-prediction",
    summary: "A drawing surface feeds normalized pixels into a lightweight digit recognizer.",
    flow: ["Pygame canvas", "Pixel normalization", "Feature extraction", "Digit model", "Prediction"],
    takeaways: ["Convert freehand strokes into a consistent input shape.", "Compare pixel patterns against learned digit features.", "Display a result immediately as the user draws."]
  },
  chess: {
    title: "chess-minimax_tool",
    summary: "A terminal chess player evaluates legal continuations and selects a strong move.",
    flow: ["Board position", "Legal moves", "Minimax search", "Position scoring", "Best move"],
    takeaways: ["Explore opponent responses recursively.", "Score positions to compare candidate lines.", "Trade search depth against calculation cost."]
  },
  ai: {
    title: "AI-Algorithms",
    summary: "Small experiments turn problem definitions into measurable candidate solutions.",
    flow: ["Problem input", "State space", "Heuristic search", "Candidate ranking", "Solution"],
    takeaways: ["Use heuristics to focus computation on promising paths.", "Keep inputs and scoring functions easy to experiment with.", "Compare strategies against the same problem."]
  },
  sorting: {
    title: "Sorting-Algorithms",
    summary: "A collection of sorting strategies makes comparisons and trade-offs visible.",
    flow: ["Unordered values", "Compare items", "Move elements", "Verify ordering"],
    takeaways: ["Implement core algorithms with clear invariants.", "Measure comparisons and swaps, not just elapsed time.", "Use complexity to explain how work grows with input size."]
  },
  neatFlappy: {
    title: "neat-flappy-bird",
    summary: "NEAT evolves a neural controller to keep a bird alive and clear pipes.",
    flow: ["Bird and next-pipe state", "Three distance inputs", "Feed-forward network", "Jump or wait", "Fitness and pipe clears"],
    takeaways: ["Evolve connection weights and network topology.", "Reward survival time and passing pipes.", "Track fitness and species across generations."]
  }
};
const architectureDialog = document.querySelector("#project-dialog");

document.querySelectorAll(".architecture-button").forEach((button) => {
  button.addEventListener("click", () => {
    const project = architectureData[button.dataset.project];
    if (!project) return;
    document.querySelector("#architecture-title").textContent = project.title;
    document.querySelector("#architecture-summary").textContent = project.summary;
    const flow = document.querySelector("#architecture-flow");
    const takeaways = document.querySelector("#architecture-takeaways");
    flow.replaceChildren();
    takeaways.replaceChildren();
    project.flow.forEach((step) => {
      const item = document.createElement("li");
      item.textContent = step;
      flow.append(item);
    });
    project.takeaways.forEach((point) => {
      const item = document.createElement("li");
      item.textContent = point;
      takeaways.append(item);
    });
    architectureDialog.showModal();
  });
});

architectureDialog.addEventListener("click", (event) => {
  if (event.target === architectureDialog) architectureDialog.close();
});

const spamInput = document.querySelector("#spam-email-input");
const spamTerms = [
  ["free", 2.6], ["win", 2.2], ["winner", 2.4], ["iphone", 2.4], ["prize", 2.1],
  ["claim", 1.8], ["click", 2], ["offer", 1.6], ["urgent", 2], ["cash", 2.2],
  ["limited", 1.2], ["guaranteed", 2], ["buy now", 3], ["loan", 1.8], ["congratulations", 1.8]
];
const spamSamples = {
  spam: "Congratulations! Win a FREE iPhone today. Claim your prize now — click here for this limited offer!",
  normal: "Meeting notes from Tuesday: Alex will share the project timeline. Please review the notes before Friday's check-in."
};

function classifyEmail() {
  const text = spamInput.value;
  const matches = [];
  let weight = 0;
  spamTerms.forEach(([token, tokenWeight]) => {
    const escaped = token.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const pattern = new RegExp(`(^|[^a-z0-9])(${escaped})(?=$|[^a-z0-9])`, "gi");
    let match;
    let count = 0;
    while ((match = pattern.exec(text)) !== null) {
      count += 1;
      if (pattern.lastIndex === match.index) pattern.lastIndex += 1;
    }
    if (count) {
      weight += tokenWeight * count;
      matches.push({ token, count });
    }
  });
  const score = Math.round(100 * (1 - Math.exp(-weight / 8)));
  const isSpam = score >= 45;
  document.querySelector("#spam-score").textContent = `${score}%`;
  document.querySelector("#spam-meter-fill").style.width = `${score}%`;
  document.querySelector("#spam-meter-fill").classList.toggle("is-spam", isSpam);
  const classification = document.querySelector("#spam-classification");
  classification.classList.toggle("is-spam", isSpam);
  classification.textContent = text.trim()
    ? isSpam ? "Likely spam — review before opening." : "Likely legitimate — no strong triggers found."
    : "Enter text to classify.";
  const highlights = document.querySelector("#spam-highlights");
  highlights.replaceChildren();
  if (!matches.length) {
    const empty = document.createElement("span");
    empty.className = "empty-token";
    empty.textContent = text.trim() ? "No trigger tokens" : "None yet";
    highlights.append(empty);
    return;
  }
  matches.forEach(({ token, count }) => {
    const mark = document.createElement("mark");
    mark.textContent = count > 1 ? `${token} ×${count}` : token;
    highlights.append(mark);
  });
}

spamInput.addEventListener("input", classifyEmail);
document.querySelectorAll("[data-spam-sample]").forEach((button) => {
  button.addEventListener("click", () => {
    spamInput.value = spamSamples[button.dataset.spamSample];
    classifyEmail();
  });
});

const pathGrid = document.querySelector("#path-grid");
const pathStatus = document.querySelector("#path-status");
const pathAlgorithm = document.querySelector("#path-algorithm");
const pathRunButton = document.querySelector("#run-path");
const pathClearButton = document.querySelector("#clear-path");
const pathColumns = 10;
const pathRows = 8;
const pathStart = 0;
const pathGoal = pathColumns * pathRows - 1;
const pathWalls = new Set();
const pathCells = [];
let pathRunning = false;
let paintingWalls = false;
let wallPaintValue = true;
let suppressedWallClick = null;
let paintedCells = new Set();

function paintWall(index, isWall) {
  if (index === pathStart || index === pathGoal) return;
  const cell = pathCells[index];
  if (isWall) pathWalls.add(index);
  else pathWalls.delete(index);
  cell.classList.toggle("is-wall", isWall);
  cell.setAttribute("aria-label", `Row ${Math.floor(index / pathColumns) + 1}, column ${index % pathColumns + 1}, ${isWall ? "wall" : "open"}`);
  clearPathResult();
  pathStatus.textContent = isWall ? "Wall added." : "Wall removed.";
}

function clearPathResult() {
  pathCells.forEach((cell) => cell.classList.remove("is-visited", "is-path"));
  pathGrid.classList.remove("is-unreachable");
}

for (let index = 0; index < pathColumns * pathRows; index += 1) {
  const cell = document.createElement("button");
  const isStart = index === pathStart;
  const isGoal = index === pathGoal;
  cell.className = `path-cell${isStart ? " is-start" : ""}${isGoal ? " is-goal" : ""}`;
  cell.type = "button";
  cell.dataset.index = String(index);
  cell.textContent = isStart ? "S" : isGoal ? "G" : "";
  cell.setAttribute("aria-label", isStart ? "Start" : isGoal ? "Goal" : `Row ${Math.floor(index / pathColumns) + 1}, column ${index % pathColumns + 1}, open`);
  pathCells.push(cell);
  pathGrid.append(cell);
}

pathGrid.addEventListener("pointerdown", (event) => {
  const cell = event.target.closest(".path-cell");
  if (!cell || pathRunning) return;
  event.preventDefault();
  const index = Number(cell.dataset.index);
  paintingWalls = true;
  wallPaintValue = !pathWalls.has(index);
  paintedCells = new Set();
  suppressedWallClick = index;
  pathGrid.setPointerCapture(event.pointerId);
  paintWall(index, wallPaintValue);
  paintedCells.add(index);
});

pathGrid.addEventListener("pointermove", (event) => {
  if (!paintingWalls) return;
  const target = document.elementFromPoint(event.clientX, event.clientY);
  const cell = target && target.closest(".path-cell");
  if (!cell || pathRunning) return;
  const index = Number(cell.dataset.index);
  if (paintedCells.has(index)) return;
  paintWall(index, wallPaintValue);
  paintedCells.add(index);
});

pathGrid.addEventListener("pointerup", () => {
  paintingWalls = false;
  window.setTimeout(() => {
    suppressedWallClick = null;
    paintedCells.clear();
  }, 0);
});
pathGrid.addEventListener("pointercancel", () => {
  paintingWalls = false;
  suppressedWallClick = null;
});
pathGrid.addEventListener("click", (event) => {
  const cell = event.target.closest(".path-cell");
  if (!cell || pathRunning) return;
  const index = Number(cell.dataset.index);
  if (event.detail > 0 && suppressedWallClick === index) {
    suppressedWallClick = null;
    return;
  }
  if (event.detail === 0) paintWall(index, !pathWalls.has(index));
});

function pathNeighbors(index) {
  const row = Math.floor(index / pathColumns);
  const column = index % pathColumns;
  return [
    row > 0 ? index - pathColumns : -1,
    column < pathColumns - 1 ? index + 1 : -1,
    row < pathRows - 1 ? index + pathColumns : -1,
    column > 0 ? index - 1 : -1
  ].filter((next) => next !== -1);
}

function pathHeuristic(index) {
  if (pathAlgorithm.value === "dijkstra") return 0;
  const row = Math.floor(index / pathColumns);
  const column = index % pathColumns;
  const goalRow = Math.floor(pathGoal / pathColumns);
  const goalColumn = pathGoal % pathColumns;
  return Math.abs(goalRow - row) + Math.abs(goalColumn - column);
}

function waitForPathFrame(delay = 14) {
  return new Promise((resolve) => window.setTimeout(resolve, delay));
}

async function findPath() {
  if (pathRunning) return;
  pathRunning = true;
  pathGrid.classList.add("is-searching");
  pathRunButton.disabled = true;
  pathClearButton.disabled = true;
  pathAlgorithm.disabled = true;
  clearPathResult();
  pathStatus.textContent = `Searching with ${pathAlgorithm.options[pathAlgorithm.selectedIndex].text}…`;
  const open = [pathStart];
  const costs = Array(pathCells.length).fill(Infinity);
  const previous = Array(pathCells.length).fill(-1);
  const visited = new Set();
  costs[pathStart] = 0;
  let explored = 0;

  try {
    while (open.length) {
      let bestAt = 0;
      for (let index = 1; index < open.length; index += 1) {
        const candidate = open[index];
        const currentBest = open[bestAt];
        if (costs[candidate] + pathHeuristic(candidate) < costs[currentBest] + pathHeuristic(currentBest)) bestAt = index;
      }
      const current = open.splice(bestAt, 1)[0];
      if (visited.has(current)) continue;
      visited.add(current);
      explored += 1;
      if (current === pathGoal) break;
      if (current !== pathStart) pathCells[current].classList.add("is-visited");
      await waitForPathFrame();

      pathNeighbors(current).forEach((next) => {
        if (pathWalls.has(next) || visited.has(next)) return;
        const tentative = costs[current] + 1;
        if (tentative < costs[next]) {
          costs[next] = tentative;
          previous[next] = current;
          if (!open.includes(next)) open.push(next);
        }
      });
    }

    if (!visited.has(pathGoal)) {
      pathGrid.classList.add("is-unreachable");
      pathStatus.textContent = `No route found · ${explored} nodes checked.`;
      return;
    }

    const route = [];
    for (let cursor = pathGoal; cursor !== -1; cursor = previous[cursor]) route.push(cursor);
    route.reverse();
    for (const index of route.slice(1, -1)) {
      pathCells[index].classList.remove("is-visited");
      pathCells[index].classList.add("is-path");
      await waitForPathFrame(24);
    }
    pathStatus.textContent = `Path found · ${route.length - 1} steps · ${explored} nodes checked.`;
  } finally {
    pathRunning = false;
    pathGrid.classList.remove("is-searching");
    pathRunButton.disabled = false;
    pathClearButton.disabled = false;
    pathAlgorithm.disabled = false;
  }
}

pathRunButton.addEventListener("click", findPath);
pathClearButton.addEventListener("click", () => {
  pathWalls.clear();
  pathCells.forEach((cell, index) => {
    cell.classList.remove("is-wall");
    if (index !== pathStart && index !== pathGoal) {
      cell.setAttribute("aria-label", `Row ${Math.floor(index / pathColumns) + 1}, column ${index % pathColumns + 1}, open`);
    }
  });
  clearPathResult();
  pathStatus.textContent = "Walls cleared. Ready to search.";
});

document.querySelector("#current-year").textContent = new Date().getFullYear();

const toastElement = document.querySelector("#site-toast");
let toastTimer = null;

function showToast(message, type = "success") {
  if (toastTimer !== null) window.clearTimeout(toastTimer);
  toastElement.textContent = message;
  toastElement.classList.toggle("is-error", type === "error");
  toastElement.classList.add("is-visible");
  toastTimer = window.setTimeout(() => {
    toastElement.classList.remove("is-visible");
    toastTimer = null;
  }, 3600);
}

async function copyEmail() {
  const email = "noah@blackbox.rocks";
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(email);
    } else {
      const field = document.createElement("textarea");
      field.value = email;
      field.setAttribute("readonly", "");
      field.style.position = "fixed";
      field.style.opacity = "0";
      document.body.append(field);
      let copied = false;
      try {
        field.select();
        copied = document.execCommand("copy");
      } finally {
        field.remove();
      }
      if (!copied) throw new Error("Clipboard access was denied.");
    }
    showToast(`Copied ${email} to clipboard!`);
  } catch {
    showToast(`Could not copy the address. Please copy ${email} manually.`, "error");
  }
}

document.querySelectorAll("[data-copy-email]").forEach((link) => {
  link.addEventListener("click", (event) => {
    event.preventDefault();
    copyEmail();
  });
});

const commandDialog = document.querySelector("#command-dialog");
const commandSearch = document.querySelector("#command-search");
const commandList = document.querySelector("#command-list");
const commandEmpty = document.querySelector("#command-empty");
const commandOpenButton = document.querySelector("#command-open");
const commandItems = Array.from(commandList.querySelectorAll("li"));

function visibleCommands() {
  return commandItems
    .filter((item) => !item.hidden)
    .map((item) => item.querySelector("button"));
}

function filterCommands() {
  const query = commandSearch.value.trim().toLowerCase();
  commandItems.forEach((item) => {
    item.hidden = !item.textContent.toLowerCase().includes(query);
  });
  commandEmpty.hidden = commandItems.some((item) => !item.hidden);
}

function openCommandMenu() {
  if (commandDialog.open) return;
  commandSearch.value = "";
  filterCommands();
  commandDialog.showModal();
  commandSearch.focus();
}

function runCommand(button) {
  const action = button.dataset.command;
  commandDialog.close();
  if (action === "theme") {
    setTheme(button.dataset.theme);
    showToast(`${button.dataset.theme[0].toUpperCase()}${button.dataset.theme.slice(1)} theme enabled.`);
  } else if (action === "copy-email") {
    copyEmail();
  } else {
    const section = document.querySelector(button.dataset.target);
    if (section) {
      section.scrollIntoView({
        behavior: reducedMotion.matches ? "auto" : "smooth",
        block: "start"
      });
    }
  }
}

commandOpenButton.addEventListener("click", openCommandMenu);
document.querySelector("#command-close").addEventListener("click", () => commandDialog.close());
commandSearch.addEventListener("input", filterCommands);
commandSearch.addEventListener("keydown", (event) => {
  const buttons = visibleCommands();
  if (event.key === "ArrowDown" && buttons.length) {
    event.preventDefault();
    buttons[0].focus();
  } else if (event.key === "ArrowUp" && buttons.length) {
    event.preventDefault();
    buttons[buttons.length - 1].focus();
  } else if (event.key === "Enter" && buttons.length) {
    event.preventDefault();
    runCommand(buttons[0]);
  }
});
commandList.addEventListener("keydown", (event) => {
  if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
  const buttons = visibleCommands();
  const currentIndex = buttons.indexOf(document.activeElement);
  const direction = event.key === "ArrowDown" ? 1 : -1;
  const nextIndex = (currentIndex + direction + buttons.length) % buttons.length;
  if (buttons.length) {
    event.preventDefault();
    buttons[nextIndex].focus();
  }
});
commandList.addEventListener("click", (event) => {
  const button = event.target.closest("button[data-command]");
  if (button) runCommand(button);
});
commandDialog.addEventListener("click", (event) => {
  if (event.target === commandDialog) commandDialog.close();
});
document.addEventListener("keydown", (event) => {
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
    event.preventDefault();
    openCommandMenu();
  }
});

const navLinks = Array.from(document.querySelectorAll(".nav-links a"));
const navSections = navLinks
  .map((link) => document.querySelector(link.getAttribute("href")))
  .filter(Boolean);

function setActiveNav(section) {
  navLinks.forEach((link) => {
    const active = section && link.hash === `#${section.id}`;
    link.classList.toggle("is-active", active);
    if (active) link.setAttribute("aria-current", "location");
    else link.removeAttribute("aria-current");
  });
}

if ("IntersectionObserver" in window) {
  const visibleNavSections = new Map();
  const navObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) visibleNavSections.set(entry.target, entry);
      else visibleNavSections.delete(entry.target);
    });
    const activeEntry = Array.from(visibleNavSections.values())
      .sort((a, b) => Math.abs(a.boundingClientRect.top) - Math.abs(b.boundingClientRect.top))[0];
    setActiveNav(activeEntry ? activeEntry.target : null);
  }, { rootMargin: "-25% 0px -65% 0px", threshold: 0 });
  navSections.forEach((section) => navObserver.observe(section));

  if (!reducedMotion.matches) {
    const revealTargets = document.querySelectorAll(
      ".workflow-card, .stat-block, .project-card, .demo-card, .roadmap-step"
    );
    const revealObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-revealed");
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.08, rootMargin: "0px 0px -24px 0px" });
    revealTargets.forEach((target) => {
      target.classList.add("reveal-on-scroll");
      revealObserver.observe(target);
    });
  }
}
