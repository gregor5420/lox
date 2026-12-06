import "./styles/main.css";
import { createGame } from "./games/lox/game.js";
import { getBestScore, saveBestScore } from "./core/storage.js";

const homeScreen = document.getElementById("home");
const gameScreen = document.getElementById("game-screen");
const gameOverBox = document.getElementById("game-over");
const canvas = document.getElementById("game-canvas");
const finalScoreEl = document.getElementById("final-score");
const bestScoreEl = document.getElementById("best-score");

let game = null;
let gamePromise = null;
let gameOverTimer;

// ---------- "Coming soon" message ----------
const toast = document.getElementById("toast");
let toastTimer;

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove("show"), 2200);
}

// ---------- Click ripple effect ----------
function addRipple(event) {
  const button = event.currentTarget;
  const rect = button.getBoundingClientRect();
  const size = Math.max(rect.width, rect.height);

  const ripple = document.createElement("span");
  ripple.className = "ripple";
  ripple.style.width = ripple.style.height = `${size}px`;
  ripple.style.left = `${event.clientX - rect.left - size / 2}px`;
  ripple.style.top = `${event.clientY - rect.top - size / 2}px`;

  button.appendChild(ripple);
  ripple.addEventListener("animationend", () => ripple.remove());
}

// ---------- Screens ----------
function goHome() {
  clearTimeout(gameOverTimer);
  game?.stop();
  gameOverBox.classList.add("hidden");
  gameScreen.classList.add("hidden");
  homeScreen.classList.remove("hidden");
}

function handleGameOver(score) {
  const best = Math.max(score, getBestScore());
  saveBestScore(best);
  finalScoreEl.textContent = score;
  bestScoreEl.textContent = best;
  // short delay so a late tap doesn't skip the screen
  gameOverTimer = setTimeout(() => gameOverBox.classList.remove("hidden"), 600);
}

async function openGame() {
  homeScreen.classList.add("hidden");
  gameScreen.classList.remove("hidden");
  gameOverBox.classList.add("hidden");

  try {
    gamePromise ??= createGame(canvas, { onGameOver: handleGameOver });
    game = await gamePromise;
    if (gameScreen.classList.contains("hidden")) return; // user left meanwhile
    game.reset();
  } catch (error) {
    console.error(error);
    gamePromise = null;
    goHome();
    showToast("Could not load the game images");
  }
}

function playAgain() {
  clearTimeout(gameOverTimer);
  gameOverBox.classList.add("hidden");
  game?.reset();
}

// ---------- What each button does ----------
const actions = {
  play: openGame,
  again: playAgain,
  home: goHome,
  signup: () => showToast("Sign up is coming soon"),
  score: () => showToast("Scores are coming soon"),
  about: () => showToast("About us is coming soon"),
  donate: () => showToast("Donations are coming soon"),
};

document.querySelectorAll("[data-action]").forEach((button) => {
  button.addEventListener("click", (event) => {
    addRipple(event);
    actions[button.dataset.action]?.();
  });
});