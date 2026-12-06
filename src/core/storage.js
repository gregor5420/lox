const BEST_KEY = "lox:best-score";

export function getBestScore() {
  try {
    return Number(localStorage.getItem(BEST_KEY)) || 0;
  } catch {
    return 0;
  }
}

export function saveBestScore(score) {
  try {
    localStorage.setItem(BEST_KEY, String(score));
  } catch {
    // storage unavailable, ignore
  }
}
