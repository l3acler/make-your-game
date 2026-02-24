/**
 * scoreboard.js — Reusable scoreboard overlay module
 *
 * Usage:
 *   import { showNamePrompt, submitAndShowScoreboard } from "./scoreboard.js";
 *
 *   // When the game ends:
 *   const name = await showNamePrompt(container);
 *   await submitAndShowScoreboard(container, name, score, timeString, onClose);
 */

const API_URL = "http://localhost:8080/scores";
const SCORES_PER_PAGE = 5;

// ─── Name Prompt ───────────────────────────────────────────────────────────────

/**
 * Shows a modal asking the player for their name.
 * Returns a Promise that resolves with the entered name string.
 */
export function showNamePrompt(container) {
  return new Promise((resolve) => {
    const overlay = document.createElement("div");
    Object.assign(overlay.style, {
      position: "fixed",
      inset: "0",
      background: "rgba(0,0,0,0.92)",
      display: "flex",
      alignItems: "center",
      justifyContent: "center",
      zIndex: "10000",
      fontFamily: "'Arial Black', sans-serif",
    });

    const panel = document.createElement("div");
    Object.assign(panel.style, {
      background: "linear-gradient(135deg, #1a1a2e 0%, #0a0a0a 100%)",
      border: "3px solid #ff9900",
      borderRadius: "15px",
      padding: "40px 50px",
      textAlign: "center",
      boxShadow: "0 0 40px rgba(255,153,0,0.4)",
      maxWidth: "420px",
      width: "90%",
    });

    const title = document.createElement("div");
    title.textContent = "ENTER YOUR NAME";
    Object.assign(title.style, {
      fontSize: "1.8rem",
      color: "#ff9900",
      marginBottom: "25px",
      letterSpacing: "3px",
      textShadow: "0 0 15px rgba(255,153,0,0.6)",
    });

    const input = document.createElement("input");
    input.type = "text";
    input.maxLength = 20;
    input.placeholder = "Your name...";
    Object.assign(input.style, {
      width: "100%",
      padding: "12px 16px",
      fontSize: "1.2rem",
      border: "2px solid #ff9900",
      borderRadius: "8px",
      background: "rgba(0,0,0,0.6)",
      color: "#fff",
      textAlign: "center",
      outline: "none",
      boxSizing: "border-box",
      marginBottom: "20px",
      fontFamily: "'Arial', sans-serif",
    });

    const btn = document.createElement("button");
    btn.textContent = "SUBMIT";
    Object.assign(btn.style, {
      padding: "12px 40px",
      fontSize: "1.1rem",
      fontWeight: "bold",
      background: "linear-gradient(135deg, #ff9900 0%, #ff6600 100%)",
      color: "#000",
      border: "2px solid #ffcc00",
      borderRadius: "8px",
      cursor: "pointer",
      letterSpacing: "2px",
      fontFamily: "'Arial Black', sans-serif",
      transition: "all 0.3s",
    });

    const submit = () => {
      const name = input.value.trim() || "Anonymous";
      overlay.remove();
      resolve(name);
    };

    btn.addEventListener("click", submit);
    input.addEventListener("keydown", (e) => {
      if (e.key === "Enter") submit();
    });

    panel.appendChild(title);
    panel.appendChild(input);
    panel.appendChild(btn);
    overlay.appendChild(panel);
    (container || document.body).appendChild(overlay);

    // Auto-focus after a tick so it works in all browsers
    requestAnimationFrame(() => input.focus());
  });
}

// ─── Score Submission + Scoreboard ─────────────────────────────────────────────

/**
 * POST the player's score, then GET all scores and render the scoreboard.
 * @param {HTMLElement} container  – element to append the overlay to
 * @param {string}      name      – player name
 * @param {number}      score     – final score
 * @param {string}      time      – elapsed time as "MM:SS"
 * @param {Function}    onClose   – callback when the scoreboard is dismissed
 */
export async function submitAndShowScoreboard(
  container,
  name,
  score,
  time,
  onClose,
) {
  // 1. POST the score
  try {
    await fetch(API_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, score: Math.floor(score), time }),
    });
  } catch (err) {
    console.error("Failed to POST score:", err);
  }

  // 2. GET all scores
  let allScores = [];
  try {
    const res = await fetch(API_URL);
    allScores = await res.json();
  } catch (err) {
    console.error("Failed to GET scores:", err);
  }

  // 3. Render the scoreboard
  renderScoreboard(container, allScores, name, Math.floor(score), onClose);
}

// ─── Scoreboard Renderer ──────────────────────────────────────────────────────

/**
 * Builds and appends the scoreboard overlay.  Pagination is handled entirely
 * by swapping the table body — no extra DOM nodes are created.
 */
function renderScoreboard(
  container,
  allScores,
  playerName,
  playerScore,
  onClose,
) {
  // Find the player's entry (match by name AND score to handle duplicates)
  let playerRank = -1;
  for (let i = 0; i < allScores.length; i++) {
    if (
      allScores[i].name === playerName &&
      allScores[i].score === playerScore
    ) {
      playerRank = allScores[i].rank;
      break;
    }
  }

  const totalPlayers = allScores.length;
  const totalPages = Math.max(1, Math.ceil(totalPlayers / SCORES_PER_PAGE));
  let currentPage = 1;

  // If we know the player's rank, jump to their page
  if (playerRank > 0) {
    currentPage = Math.ceil(playerRank / SCORES_PER_PAGE);
  }

  // ── Percentile banner ──
  let bannerText = "";
  if (playerRank > 0 && totalPlayers > 0) {
    const percentile = Math.max(
      1,
      Math.ceil((playerRank / totalPlayers) * 100),
    );
    const ordinal = getOrdinal(playerRank);
    bannerText = `Congrats ${playerName}, you are in the top ${percentile}%, on the ${ordinal} position.`;
  }

  // ── Build overlay ──
  const overlay = document.createElement("div");
  Object.assign(overlay.style, {
    position: "fixed",
    inset: "0",
    background: "rgba(0,0,0,0.95)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    zIndex: "10000",
    fontFamily: "'Arial', sans-serif",
  });

  const card = document.createElement("div");
  Object.assign(card.style, {
    background: "linear-gradient(135deg, #1a1a2e 0%, #0a0a0a 100%)",
    border: "3px solid #ff9900",
    borderRadius: "15px",
    padding: "30px 40px",
    textAlign: "center",
    boxShadow: "0 0 40px rgba(255,153,0,0.4)",
    maxWidth: "600px",
    width: "95%",
    color: "#fff",
  });

  // Title
  const title = document.createElement("div");
  title.textContent = "SCOREBOARD";
  Object.assign(title.style, {
    fontSize: "2rem",
    color: "#ff9900",
    marginBottom: "10px",
    letterSpacing: "4px",
    fontFamily: "'Arial Black', sans-serif",
    textShadow: "0 0 15px rgba(255,153,0,0.6)",
  });
  card.appendChild(title);

  // Banner
  if (bannerText) {
    const banner = document.createElement("div");
    banner.textContent = bannerText;
    Object.assign(banner.style, {
      fontSize: "0.95rem",
      color: "#00ff88",
      marginBottom: "18px",
      textShadow: "0 0 10px rgba(0,255,136,0.4)",
    });
    card.appendChild(banner);
  }

  // Table wrapper (we will only replace tbody on page change)
  const table = document.createElement("table");
  Object.assign(table.style, {
    width: "100%",
    borderCollapse: "collapse",
    marginBottom: "16px",
  });

  // Thead
  const thead = document.createElement("thead");
  thead.innerHTML = `<tr>
    <th style="padding:8px 4px;border-bottom:2px solid #ff9900;color:#ff9900;text-align:left;width:15%;">Rank</th>
    <th style="padding:8px 4px;border-bottom:2px solid #ff9900;color:#ff9900;text-align:left;width:35%;">Name</th>
    <th style="padding:8px 4px;border-bottom:2px solid #ff9900;color:#ff9900;text-align:right;width:30%;">Score</th>
    <th style="padding:8px 4px;border-bottom:2px solid #ff9900;color:#ff9900;text-align:right;width:20%;">Time</th>
  </tr>`;
  table.appendChild(thead);

  const tbody = document.createElement("tbody");
  table.appendChild(tbody);
  card.appendChild(table);

  // Pagination bar
  const paginationBar = document.createElement("div");
  Object.assign(paginationBar.style, {
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    gap: "18px",
    marginBottom: "18px",
  });

  const btnStyle = {
    padding: "6px 18px",
    fontSize: "1rem",
    fontWeight: "bold",
    background: "transparent",
    color: "#ff9900",
    border: "2px solid #ff9900",
    borderRadius: "6px",
    cursor: "pointer",
    fontFamily: "'Arial Black', sans-serif",
    transition: "all 0.2s",
  };

  const prevBtn = document.createElement("button");
  prevBtn.textContent = "← Prev";
  Object.assign(prevBtn.style, btnStyle);

  const pageLabel = document.createElement("span");
  Object.assign(pageLabel.style, {
    color: "#ccc",
    fontSize: "1rem",
  });

  const nextBtn = document.createElement("button");
  nextBtn.textContent = "Next →";
  Object.assign(nextBtn.style, btnStyle);

  paginationBar.appendChild(prevBtn);
  paginationBar.appendChild(pageLabel);
  paginationBar.appendChild(nextBtn);
  card.appendChild(paginationBar);

  // ── Post-game action buttons ──
  const actionRow = document.createElement("div");
  Object.assign(actionRow.style, {
    display: "flex",
    justifyContent: "center",
    gap: "14px",
    flexWrap: "wrap",
    marginTop: "8px",
  });

  function makeActionBtn(label, bg, color, border) {
    const b = document.createElement("button");
    b.textContent = label;
    Object.assign(b.style, {
      padding: "11px 22px",
      fontSize: "0.95rem",
      fontWeight: "bold",
      background: bg,
      color: color,
      border: border,
      borderRadius: "8px",
      cursor: "pointer",
      letterSpacing: "1.5px",
      fontFamily: "'Arial Black', sans-serif",
      transition: "all 0.2s",
      whiteSpace: "nowrap",
    });
    return b;
  }

  // 🔄 Play Again
  const playAgainBtn = makeActionBtn(
    "🔄 PLAY AGAIN",
    "linear-gradient(135deg, #ff9900 0%, #ff6600 100%)",
    "#000",
    "2px solid #ffcc00",
  );
  playAgainBtn.addEventListener("click", () => {
    overlay.remove();
    if (onClose) onClose();
  });

  // 🏠 Home
  const homeBtn = makeActionBtn(
    "🏠 HOME",
    "transparent",
    "#ff9900",
    "2px solid #ff9900",
  );
  homeBtn.addEventListener("click", () => {
    overlay.remove();
    window.location.href = "home.html";
  });

  // 🏆 See Leaderboard
  const lbBtn = makeActionBtn(
    "🏆 LEADERBOARD",
    "transparent",
    "#aaa",
    "2px solid #555",
  );
  lbBtn.addEventListener("click", () => {
    overlay.remove();
    window.location.href = "home.html?leaderboard=1";
  });

  actionRow.appendChild(playAgainBtn);
  actionRow.appendChild(homeBtn);
  actionRow.appendChild(lbBtn);
  card.appendChild(actionRow);

  overlay.appendChild(card);
  (container || document.body).appendChild(overlay);

  // ── Render helpers ──

  function renderPage() {
    const start = (currentPage - 1) * SCORES_PER_PAGE;
    const pageScores = allScores.slice(start, start + SCORES_PER_PAGE);

    tbody.innerHTML = "";
    for (const s of pageScores) {
      const isCurrentPlayer = s.name === playerName && s.score === playerScore;

      const tr = document.createElement("tr");
      Object.assign(tr.style, {
        background: isCurrentPlayer ? "rgba(0,255,136,0.12)" : "transparent",
        borderLeft: isCurrentPlayer
          ? "3px solid #00ff88"
          : "3px solid transparent",
      });

      tr.innerHTML = `
        <td style="padding:8px 4px;color:${isCurrentPlayer ? "#00ff88" : "#ccc"};text-align:left;">${getOrdinal(s.rank)}</td>
        <td style="padding:8px 4px;color:${isCurrentPlayer ? "#00ff88" : "#fff"};text-align:left;font-weight:${isCurrentPlayer ? "bold" : "normal"};">${escapeHtml(s.name)}</td>
        <td style="padding:8px 4px;color:${isCurrentPlayer ? "#00ff88" : "#ff9900"};text-align:right;">${s.score}</td>
        <td style="padding:8px 4px;color:${isCurrentPlayer ? "#00ff88" : "#aaa"};text-align:right;">${s.time}</td>
      `;
      tbody.appendChild(tr);
    }

    // Empty rows to keep table height stable
    for (let i = pageScores.length; i < SCORES_PER_PAGE; i++) {
      const tr = document.createElement("tr");
      tr.innerHTML = `<td style="padding:8px 4px;">&nbsp;</td><td></td><td></td><td></td>`;
      tbody.appendChild(tr);
    }

    pageLabel.textContent = `Page ${currentPage} / ${totalPages}`;
    prevBtn.disabled = currentPage <= 1;
    nextBtn.disabled = currentPage >= totalPages;
    prevBtn.style.opacity = prevBtn.disabled ? "0.35" : "1";
    nextBtn.style.opacity = nextBtn.disabled ? "0.35" : "1";
    prevBtn.style.cursor = prevBtn.disabled ? "default" : "pointer";
    nextBtn.style.cursor = nextBtn.disabled ? "default" : "pointer";
  }

  prevBtn.addEventListener("click", () => {
    if (currentPage > 1) {
      currentPage--;
      renderPage();
    }
  });

  nextBtn.addEventListener("click", () => {
    if (currentPage < totalPages) {
      currentPage++;
      renderPage();
    }
  });

  renderPage();
}

// ─── Utility ──────────────────────────────────────────────────────────────────

function getOrdinal(n) {
  const s = ["th", "st", "nd", "rd"];
  const v = n % 100;
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
}

function escapeHtml(str) {
  const d = document.createElement("div");
  d.textContent = str;
  return d.innerHTML;
}

/**
 * Helper: format seconds into "MM:SS"
 */
export function formatElapsedTime(startTimestamp) {
  const elapsedMs = Date.now() - startTimestamp;
  const totalSec = Math.floor(elapsedMs / 1000);
  const m = String(Math.floor(totalSec / 60)).padStart(2, "0");
  const s = String(totalSec % 60).padStart(2, "0");
  return `${m}:${s}`;
}
