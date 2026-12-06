import { CONFIG } from "./config.js";

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error(`Could not load ${src}`));
    img.src = src;
  });
}

function circleHitsRect(cx, cy, r, rx, ry, rw, rh) {
  const nearestX = Math.max(rx, Math.min(cx, rx + rw));
  const nearestY = Math.max(ry, Math.min(cy, ry + rh));
  const dx = cx - nearestX;
  const dy = cy - nearestY;
  return dx * dx + dy * dy < r * r;
}

export async function createGame(canvas, { onGameOver }) {
  const [background, ballImage] = await Promise.all([
    loadImage("/images/background.jpg"),
    loadImage("/images/basketball.png"),
  ]);

  const H = CONFIG.height;
  let W = CONFIG.minWidth; // width adapts to the screen shape
  const ctx = canvas.getContext("2d");

  const ballW = CONFIG.ballSize;
  const ballH = CONFIG.ballSize * (ballImage.height / ballImage.width);
  const radius = (CONFIG.ballSize / 2) * CONFIG.hitboxScale;

  let state = "ready"; // ready -> playing -> over
  let running = false;
  let frameId = null;
  let lastTime = 0;
  let ball, barriers, score, nextBarrierX, lastGapY;

  // ---------- Screen size ----------
  function ballX() {
    return Math.max(120, Math.min(W * 0.3, 300));
  }

  function resize() {
    const boxW = canvas.clientWidth;
    const boxH = canvas.clientHeight;
    if (!boxW || !boxH) return; // game screen is hidden

    W = Math.round(
      Math.min(CONFIG.maxWidth, Math.max(CONFIG.minWidth, (boxW / boxH) * H))
    );

    // sharp graphics on high-resolution screens
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const scale = Math.min(boxW / W, boxH / H) * dpr;
    canvas.width = Math.round(W * scale);
    canvas.height = Math.round(H * scale);
    ctx.setTransform(scale, 0, 0, scale, 0, 0);

    if (ball) ball.x = ballX();
  }

  function resetState() {
    state = "ready";
    ball = { x: ballX(), y: H / 2, vy: 0, angle: 0 };
    barriers = [];
    score = 0;
    nextBarrierX = W + 120;
    lastGapY = null;
  }

  // ---------- Barriers ----------
  function randomGapY() {
    const min = CONFIG.gapMargin;
    const max = H - CONFIG.gapMargin - CONFIG.gapSize;
    let low = min;
    let high = max;
    if (lastGapY !== null) {
      low = Math.max(min, lastGapY - CONFIG.maxGapShift);
      high = Math.min(max, lastGapY + CONFIG.maxGapShift);
    }
    lastGapY = low + Math.random() * (high - low);
    return lastGapY;
  }

  function addBarrier(x) {
    barriers.push({ x, gapY: randomGapY(), passed: false });
  }

  // ---------- Game logic ----------
  function flap() {
    if (state === "ready") state = "playing";
    if (state === "playing") ball.vy = CONFIG.jumpSpeed;
  }

  function endGame() {
    state = "over";
    onGameOver(score);
  }

  function update(dt) {
    ball.angle += CONFIG.spinSpeed * dt;

    if (state === "ready") {
      ball.y = H / 2 + Math.sin(performance.now() / 300) * 8;
      return;
    }
    if (state !== "playing") return;

    // ball physics
    ball.vy += CONFIG.gravity * dt;
    ball.y += ball.vy * dt;
    if (ball.y < radius) {
      ball.y = radius; // ceiling stops the ball
      ball.vy = 0;
    }
    if (ball.y > H - radius) {
      endGame(); // hitting the bottom ends the run
      return;
    }

    // barriers: move, create, remove
    const move = CONFIG.barrierSpeed * dt;
    barriers.forEach((b) => (b.x -= move));
    nextBarrierX -= move;
    while (nextBarrierX < W + CONFIG.barrierWidth) {
      addBarrier(nextBarrierX);
      nextBarrierX += CONFIG.barrierSpacing;
    }
    barriers = barriers.filter((b) => b.x + CONFIG.barrierWidth > -10);

    // score and collisions
    for (const b of barriers) {
      if (!b.passed && b.x + CONFIG.barrierWidth < ball.x - radius) {
        b.passed = true;
        score += 1;
      }
      const bottomY = b.gapY + CONFIG.gapSize;
      const hitTop = circleHitsRect(ball.x, ball.y, radius, b.x, 0, CONFIG.barrierWidth, b.gapY);
      const hitBottom = circleHitsRect(ball.x, ball.y, radius, b.x, bottomY, CONFIG.barrierWidth, H - bottomY);
      if (hitTop || hitBottom) {
        endGame();
        return;
      }
    }
  }

  // ---------- Drawing ----------
  function drawBackground() {
    const scale = Math.max(W / background.width, H / background.height);
    const w = background.width * scale;
    const h = background.height * scale;
    ctx.drawImage(background, (W - w) / 2, (H - h) / 2, w, h);
  }

  function drawBlock(x, y, w, h) {
    ctx.fillStyle = CONFIG.barrierColor;
    ctx.fillRect(x, y, w, h);
    ctx.fillStyle = "rgba(255, 255, 255, 0.25)";
    ctx.fillRect(x + 12, y, 12, h);
    ctx.strokeStyle = CONFIG.barrierBorder;
    ctx.lineWidth = 4;
    ctx.strokeRect(x, y, w, h);
  }

  function drawBarrier(b) {
    const bottomY = b.gapY + CONFIG.gapSize;
    drawBlock(b.x, -10, CONFIG.barrierWidth, b.gapY + 10);
    drawBlock(b.x, bottomY, CONFIG.barrierWidth, H - bottomY + 10);
  }

  function drawBall() {
    ctx.save();
    ctx.translate(ball.x, ball.y);
    ctx.rotate(ball.angle);
    ctx.drawImage(ballImage, -ballW / 2, -ballH / 2, ballW, ballH);
    ctx.restore();
  }

  function drawText(text, x, y, size) {
    ctx.font = `${size}px "Arial Black", Impact, sans-serif`;
    ctx.textAlign = "center";
    ctx.lineJoin = "round";
    ctx.lineWidth = size / 5;
    ctx.strokeStyle = "rgba(0, 0, 0, 0.6)";
    ctx.fillStyle = "#fff";
    ctx.strokeText(text, x, y);
    ctx.fillText(text, x, y);
  }

  function draw() {
    drawBackground();
    barriers.forEach(drawBarrier);
    drawBall();
    if (state === "ready") drawText("Tap to start", W / 2, H / 2 + 120, 40);
    else drawText(String(score), W / 2, 110, 80);
  }

  // ---------- Loop ----------
  function frame(time) {
    if (!running) return;
    const dt = Math.min((time - lastTime) / 1000, 0.05);
    lastTime = time;
    update(dt);
    draw();
    frameId = requestAnimationFrame(frame);
  }

  function startLoop() {
    cancelAnimationFrame(frameId);
    running = true;
    lastTime = performance.now();
    frameId = requestAnimationFrame(frame);
  }

  // ---------- Controls ----------
  canvas.addEventListener("pointerdown", (event) => {
    event.preventDefault();
    flap();
  });

  window.addEventListener("keydown", (event) => {
    if (!running) return;
    if (event.code === "Space" || event.code === "ArrowUp") {
      event.preventDefault();
      if (!event.repeat) flap();
    }
  });

  window.addEventListener("resize", resize);

  resize();
  resetState();

  return {
    reset() {
      resize();
      resetState();
      startLoop();
    },
    stop() {
      running = false;
      cancelAnimationFrame(frameId);
    },
  };
}