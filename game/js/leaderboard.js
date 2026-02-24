const LB_API = "http://localhost:8080/scores";
const LB_PER_PAGE = 5;
let lbAllScores = [];
let lbCurrentPage = 1;

function getOrdinal(n) {
  const s = ["th", "st", "nd", "rd"],
    v = n % 100;
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
}

async function fetchLeaderboard() {
  const status = document.getElementById("lb-status");
  const table = document.getElementById("lb-table");
  const empty = document.getElementById("lb-empty");
  const pagination = document.getElementById("lb-pagination");

  status.style.display = "block";
  status.textContent = "Loading...";
  table.style.display = "none";
  empty.style.display = "none";
  pagination.style.display = "none";

  try {
    const res = await fetch(LB_API);
    lbAllScores = await res.json();
  } catch (e) {
    status.textContent =
      "⚠ Could not reach server. Run: cd server && go run main.go";
    return;
  }

  status.style.display = "none";

  if (!lbAllScores.length) {
    empty.style.display = "block";
    return;
  }

  lbCurrentPage = 1;
  table.style.display = "table";
  if (lbAllScores.length > LB_PER_PAGE) {
    pagination.style.display = "flex";
  }
  renderLbPage();
}

function renderLbPage() {
  const tbody = document.getElementById("lb-tbody");
  const totalPages = Math.max(1, Math.ceil(lbAllScores.length / LB_PER_PAGE));
  const start = (lbCurrentPage - 1) * LB_PER_PAGE;
  const page = lbAllScores.slice(start, start + LB_PER_PAGE);

  tbody.innerHTML = "";
  page.forEach((s) => {
    const tr = document.createElement("tr");
    tr.innerHTML = `
            <td class="lb-cell-rank">${getOrdinal(s.rank)}</td>
            <td class="lb-cell-name">${s.name.replace(/</g, "&lt;")}</td>
            <td class="lb-cell-score">${s.score}</td>
            <td class="lb-cell-time">${s.time}</td>
        `;
    tbody.appendChild(tr);
  });

  // Empty rows to keep table height stable
  for (let i = page.length; i < LB_PER_PAGE; i++) {
    const tr = document.createElement("tr");
    tr.innerHTML =
      '<td class="lb-cell-empty">&nbsp;</td><td></td><td></td><td></td>';
    tbody.appendChild(tr);
  }

  document.getElementById("lb-page-label").textContent =
    `Page ${lbCurrentPage} / ${totalPages}`;
  document.getElementById("lb-prev").disabled = lbCurrentPage <= 1;
  document.getElementById("lb-next").disabled = lbCurrentPage >= totalPages;
}

function lbChangePage(dir) {
  const totalPages = Math.max(1, Math.ceil(lbAllScores.length / LB_PER_PAGE));
  lbCurrentPage = Math.max(1, Math.min(totalPages, lbCurrentPage + dir));
  renderLbPage();
}

function openLeaderboard() {
  document.getElementById("leaderboard-modal").style.display = "flex";
  fetchLeaderboard();
}

function closeLeaderboard() {
  document.getElementById("leaderboard-modal").style.display = "none";
}

// Close on backdrop click
document.addEventListener("DOMContentLoaded", function () {
  document
    .getElementById("leaderboard-modal")
    .addEventListener("click", function (e) {
      if (e.target === this) closeLeaderboard();
    });
});
