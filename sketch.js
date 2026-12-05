// =====================================================
// 全育盃賽程查詢系統
// 直式時間軸版本：依時間排列，同時段賽事並列
// =====================================================

// 讀取外部 scheduleData.js 的資料
const BASE_DATA = window.SCHEDULE_DATA || [];
const ALL_DATA = [];
let liveWarnings = [];

// =====================================================
// 臨時異動引擎：把 liveUpdates.js 的異動套用到原始賽程
// =====================================================

function minutesToTime(min) {
  const h = Math.floor(min / 60);
  const m = ((min % 60) + 60) % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

// timeMode："orig" 用「原訂時間」比對；其餘用「目前（可能已延後）的時間」比對
function matchesTarget(m, u, timeMode) {
  if (u.sport && m.sport !== u.sport) return false;
  if (u.date && m.date !== u.date) return false;
  if (u.venue && m.venue !== u.venue) return false;
  if (u.time) {
    const t = timeMode === "orig" ? m.origTime || m.time : m.time;
    if (t !== u.time) return false;
  }
  if (u.stage && !String(m.stage).includes(u.stage)) return false;
  if (u.team && !(String(m.teamA).includes(u.team) || String(m.teamB).includes(u.team))) return false;
  return true;
}

function computeLiveData(updates) {
  liveWarnings = [];

  const data = BASE_DATA.map((m) => ({ ...m }));

  (Array.isArray(updates) ? updates : []).forEach((u, idx) => {
    const label = `第 ${idx + 1} 筆異動（${u && u.action ? u.action : "沒有 action"}）`;

    if (!u || !u.action) {
      liveWarnings.push(`${label}：缺少 action`);
      return;
    }

    // ---------- 新增加賽 ----------
    if (u.action === "add") {
      const missing = ["sport", "date", "time", "venue", "teamA"].filter((k) => !u[k]);

      if (missing.length) {
        liveWarnings.push(`${label}：加賽缺少欄位 ${missing.join("、")}`);
        return;
      }

      data.push({
        duration: 50,
        type: "prelim",
        stage: "加賽",
        teamB: "",
        location:
          u.location ||
          (typeof resolveLocation === "function" ? resolveLocation(u.sport, u.date) : ""),
        ...u,
        status: "added",
        note: u.note || ""
      });
      return;
    }

    if (!["delay", "cancel", "edit", "result", "finish"].includes(u.action)) {
      liveWarnings.push(`${label}：不認得的 action（只能是 delay / cancel / edit / result / finish / add）`);
      return;
    }

    if (u.action === "delay" && typeof u.minutes !== "number") {
      liveWarnings.push(`${label}：minutes 必須是數字（例如 20 或 -10）`);
      return;
    }

    if (u.action === "edit" && (!u.set || typeof u.set !== "object")) {
      liveWarnings.push(`${label}：edit 需要 set: { ... }`);
      return;
    }

    if (
      u.action === "result" &&
      u.scoreA === undefined &&
      u.scoreB === undefined &&
      !u.winner
    ) {
      liveWarnings.push(`${label}：result 至少要填 scoreA、scoreB 或 winner 其中之一`);
      return;
    }

    let hit = 0;

    // 找出要處理的比賽：
    // - delay 的時間（time / from / to）一律用「目前時間」
    // - 其他動作的 time：優先用「原訂時間」（賽程表上印的時間）；
    //   找不到時才改用「延後後的新時間」，避免延後後的時間和別場原訂時間撞在一起
    let pool;

    if (u.action !== "delay" && u.time) {
      pool = data.filter((m) => matchesTarget(m, u, "orig"));

      if (pool.length === 0) {
        pool = data.filter((m) => matchesTarget(m, u, "cur"));
      }
    } else {
      pool = data.filter((m) => matchesTarget(m, u, "cur"));
    }

    // 登記比分一次只能對到一場，否則寧可不套用也不要寫錯場
    if (u.action === "result" && pool.length > 1) {
      liveWarnings.push(
        `${label}：同時對到 ${pool.length} 場比賽，為避免登記錯場所以沒有套用（請加上 venue 或確認時間）`
      );
      return;
    }

    pool.forEach((m) => {

      if (u.action === "delay") {
        const t = timeToMinutes(m.time);

        if (u.from && t < timeToMinutes(u.from)) return;
        if (u.to && t > timeToMinutes(u.to)) return;
        if (m.status === "cancelled") return;

        hit++;
        m.origTime = m.origTime || m.time;
        m.time = minutesToTime(t + u.minutes);
        if (m.status !== "added") m.status = "delayed";
        if (u.note) m.note = u.note;
        return;
      }

      if (u.action === "cancel") {
        hit++;
        m.status = "cancelled";
        if (u.note) m.note = u.note;
        return;
      }

      if (u.action === "finish") {
        hit++;
        m.finished = true;
        if (u.note) m.note = u.note;
        return;
      }

      if (u.action === "result") {
        hit++;

        let winner = "";
        const w = u.winner === undefined ? "" : String(u.winner).trim();
        const a = u.scoreA === undefined || u.scoreA === "" ? NaN : Number(u.scoreA);
        const b = u.scoreB === undefined || u.scoreB === "" ? NaN : Number(u.scoreB);

        if (w) {
          if (w.toUpperCase() === "A") winner = "A";
          else if (w.toUpperCase() === "B") winner = "B";
          else if (String(m.teamA).includes(w)) winner = "A";
          else if (m.teamB && String(m.teamB).includes(w)) winner = "B";
          else liveWarnings.push(`${label}：winner「${w}」不是 A、B，也對不到這場的任何一隊`);
        } else if (!isNaN(a) && !isNaN(b) && a !== b) {
          winner = a > b ? "A" : "B";
        }

        m.result = {
          scoreA: u.scoreA === undefined ? "" : u.scoreA,
          scoreB: u.scoreB === undefined ? "" : u.scoreB,
          winner,
          detail: u.detail || ""
        };

        if (u.note) m.note = u.note;
        return;
      }

      if (u.action === "edit") {
        hit++;

        if (u.set.time && u.set.time !== m.time) {
          m.origTime = m.origTime || m.time;
        }

        const onlyTime = Object.keys(u.set).every((k) => k === "time");

        Object.assign(m, u.set);

        if (m.status !== "added") m.status = onlyTime ? "delayed" : "changed";
        if (u.note) m.note = u.note;
      }
    });

    if (hit === 0) {
      liveWarnings.push(`${label}：找不到符合的比賽（請檢查球類、日期、時間、場地是否與原賽程完全一致）`);
    }
  });

  data.forEach((m) => {
    if (m.origTime) {
      m.shiftMinutes = timeToMinutes(m.time) - timeToMinutes(m.origTime);
    }
  });

  if (liveWarnings.length) {
    console.warn("[liveUpdates] 有異動沒有套用成功：\n" + liveWarnings.join("\n"));
  }

  return data;
}

function rebuildAllData() {
  const data = computeLiveData(window.LIVE_UPDATES);
  ALL_DATA.length = 0;
  data.forEach((m) => ALL_DATA.push(m));
}

rebuildAllData();

// 異動標籤／說明
function statusBaseBadgeHtml(match) {
  const orig = match.origTime ? `・原 ${escapeHtml(match.origTime)}` : "";

  switch (match.status) {
    case "delayed": {
      const n = Number(match.shiftMinutes) || 0;
      const text = n >= 0 ? `延後 ${n} 分` : `提前 ${Math.abs(n)} 分`;
      return `<span class="live-badge delayed">${text}${orig}</span>`;
    }
    case "changed":
      return `<span class="live-badge changed">賽程異動${orig}</span>`;
    case "cancelled":
      return `<span class="live-badge cancelled">已取消</span>`;
    case "added":
      return `<span class="live-badge added">加賽</span>`;
    default:
      return "";
  }
}

function statusBadgeHtml(match) {
  return (
    statusBaseBadgeHtml(match) +
    (match.result
      ? `<span class="live-badge finished">已結束</span>`
      : match.finished
        ? `<span class="live-badge finished">已結束・成績待公布</span>`
        : "")
  );
}

// 比分區塊：左邊 A 隊、右邊 B 隊（勝方粗體加「勝」，敗方變淡）
function resultHtml(match) {
  const r = match.result;
  if (!r) return "";

  const row = (side, team, score) => {
    const cls = r.winner === side ? "win" : r.winner ? "lose" : "";

    return `
      <div class="result-row ${cls}">
        <span class="result-team">${escapeHtml(team)}</span>
        <span class="result-score">${escapeHtml(String(score))}</span>
        <span class="result-mark">${r.winner === side ? "勝" : ""}</span>
      </div>
    `;
  };

  return `
    <div class="result-box">
      ${row("A", match.teamA, r.scoreA)}
      ${match.teamB ? row("B", match.teamB, r.scoreB) : ""}
      ${r.detail ? `<div class="result-detail">${escapeHtml(r.detail)}</div>` : ""}
    </div>
  `;
}

function statusNoteHtml(match) {
  return match.note
    ? `<div class="live-note">📢 ${escapeHtml(match.note)}</div>`
    : "";
}

function statusText(match) {
  const map = { delayed: "延後／時間調整", changed: "賽程異動", cancelled: "已取消", added: "加賽" };
  let text = "";

  if (match.status && map[match.status]) {
    text +=
      ` ｜ 狀態：${map[match.status]}` +
      (match.origTime ? `（原 ${match.origTime}）` : "");
  }

  if (match.finished && !match.result) {
    text += " ｜ 狀態：已結束（成績待公布）";
  }

  if (match.result) {
    const r = match.result;
    const winnerName =
      r.winner === "A" ? match.teamA : r.winner === "B" ? match.teamB : "";

    text += ` ｜ 比分：${match.teamA} ${r.scoreA} : ${r.scoreB} ${match.teamB || ""}`;
    if (winnerName) text += ` ｜ 勝方：${winnerName}`;
    if (r.detail) text += ` ｜ ${r.detail}`;
  }

  if (match.note) text += ` ｜ 說明：${match.note}`;

  return text;
}


const SPORT_LOCATION_SUMMARY = {
  籃球: "場地：淡江大學紹謨體育館7樓（預賽 12/5｜複賽/決賽 12/6）",
  排球: "場地：12/5 真理大學體育館｜12/6 淡江大學紹謨體育館4樓",
  羽球: "場地：淡江大學紹謨體育館4樓（12/5）"
};

const state = {
  sport: "籃球",
  date: "ALL",
  stage: "ALL",
  venue: "ALL",
  keyword: "",
  selectedMatch: null
};

const COLORS = {
  prelim: "#1976a3",
  final: "#d97336",
  rest: "#9aa5b1"
};

let filteredMatches = [];
let allSportMatches = [];


// =====================================================
// 基本工具函式
// =====================================================

function timeToMinutes(time) {
  if (!time || !time.includes(":")) return 0;

  const [h, m] = time.split(":").map(Number);
  return h * 60 + m;
}

function formatFullTitle(match) {
  return match.teamB
    ? `${match.teamA} vs ${match.teamB}`
    : match.teamA;
}

function formatEndTime(match) {
  if (!match.duration) return "";

  const endMinutes = timeToMinutes(match.time) + Number(match.duration);
  const hours = Math.floor(endMinutes / 60);
  const minutes = endMinutes % 60;

  return `${String(hours).padStart(2, "0")}:${String(minutes).padStart(2, "0")}`;
}

function escapeHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

function getDateNumber(date) {
  const match = String(date || "").match(/(\d{1,2})\/(\d{1,2})/);

  if (!match) return 0;

  return Number(match[1]) * 100 + Number(match[2]);
}

function sortMatches(a, b) {
  const dateDiff = getDateNumber(a.date) - getDateNumber(b.date);

  if (dateDiff !== 0) return dateDiff;

  return timeToMinutes(a.time) - timeToMinutes(b.time);
}

function getMatchColor(type) {
  return COLORS[type] || COLORS.prelim;
}


// =====================================================
// 動態加入直式時間軸 CSS
// 不需要另外修改 style.css
// =====================================================

function injectTimelineStyles() {
  if (document.getElementById("vertical-timeline-styles")) return;

  const style = document.createElement("style");
  style.id = "vertical-timeline-styles";

  style.textContent = `
    /* 日期切換 */
    .vertical-date-switcher {
      display: flex;
      flex-wrap: wrap;
      gap: 10px;
      margin: 18px 0;
    }

    .vertical-date-btn {
      border: 1px solid #d8e2eb;
      background: #ffffff;
      color: #526579;
      padding: 10px 20px;
      border-radius: 10px;
      font-size: 14px;
      font-weight: 600;
      cursor: pointer;
      transition: 0.2s;
    }

    .vertical-date-btn:hover {
      border-color: #1976a3;
      color: #1976a3;
    }

    .vertical-date-btn.active {
      background: #1976a3;
      color: #ffffff;
      border-color: #1976a3;
    }

    /* 時間軸外層 */
    #timeline-canvas-holder {
      width: 100%;
      height: auto !important;
      min-height: 0 !important;
      overflow: visible !important;
      background: transparent;
    }

    .vertical-timeline {
      position: relative;
      display: flex;
      flex-direction: column;
      gap: 0;
      padding: 12px 0 20px;
      width: 100%;
    }

    /* 時間軸每個時間區段 */
    .vertical-time-group {
      display: grid;
      grid-template-columns: 85px minmax(0, 1fr);
      gap: 16px;
      position: relative;
      padding-bottom: 26px;
    }

    /* 左側時間 */
    .vertical-time-label {
      position: relative;
      color: #526579;
      font-size: 16px;
      font-weight: 700;
      text-align: right;
      padding-top: 12px;
      font-variant-numeric: tabular-nums;
    }

    .vertical-time-label::after {
      content: "";
      position: absolute;
      right: -23px;
      top: 18px;
      width: 11px;
      height: 11px;
      border-radius: 50%;
      background: #1976a3;
      border: 3px solid #ffffff;
      box-shadow: 0 0 0 2px #1976a3;
      z-index: 2;
    }

    /* 時間軸連接線 */
    .vertical-time-group:not(:last-child)::before {
      content: "";
      position: absolute;
      left: 107px;
      top: 27px;
      bottom: -2px;
      width: 2px;
      background: #e3eaf0;
    }

    /* 右側賽事區 */
    .vertical-match-area {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(230px, 1fr));
      gap: 12px;
      min-width: 0;
    }

    /* 賽事卡片 */
    .vertical-match-card {
      display: flex;
      flex-direction: column;
      gap: 9px;
      width: 100%;
      min-width: 0;
      padding: 15px;
      border: 1px solid #e1e8ef;
      border-left: 4px solid #1976a3;
      border-radius: 11px;
      background: #ffffff;
      text-align: left;
      cursor: pointer;
      transition: transform 0.18s, box-shadow 0.18s, border-color 0.18s;
      font-family: inherit;
      color: inherit;
    }

    .vertical-match-card.final {
      border-left-color: #d97336;
    }

    .vertical-match-card.rest {
      border-left-color: #9aa5b1;
    }

    .vertical-match-card:hover {
      transform: translateY(-2px);
      box-shadow: 0 5px 16px rgba(30, 60, 90, 0.10);
    }

    .vertical-match-card.selected {
      border-color: #1976a3;
      background: #f1f8fc;
      box-shadow: 0 0 0 2px rgba(25, 118, 163, 0.13);
    }

    .vertical-match-card.final.selected {
      border-color: #d97336;
      background: #fff8f3;
    }

    .vertical-match-top {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 6px;
    }

    .vertical-match-stage {
      font-size: 12px;
      font-weight: 700;
      color: #1976a3;
      background: #eaf4fa;
      padding: 4px 8px;
      border-radius: 5px;
    }

    .vertical-match-card.final .vertical-match-stage {
      color: #bd5b24;
      background: #fff0e5;
    }

    .vertical-match-time {
      font-size: 12px;
      color: #8291a0;
      font-variant-numeric: tabular-nums;
    }

    .vertical-match-teams {
      font-size: 16px;
      font-weight: 700;
      line-height: 1.5;
      color: #263b50;
      overflow-wrap: anywhere;
    }

    .vertical-match-info {
      display: flex;
      flex-wrap: wrap;
      gap: 6px;
    }

    .vertical-match-tag {
      display: inline-flex;
      align-items: center;
      font-size: 12px;
      color: #607487;
      background: #f2f5f8;
      padding: 5px 8px;
      border-radius: 5px;
      overflow-wrap: anywhere;
    }

    .vertical-empty {
      padding: 35px 15px;
      text-align: center;
      color: #8291a0;
      background: #f7f9fb;
      border-radius: 10px;
      font-size: 14px;
    }

    .vertical-timeline-heading {
      margin-bottom: 8px;
      font-size: 18px;
      font-weight: 700;
      color: #23374d;
    }

    /* 下方列表互動 */
    .match-row {
      cursor: pointer;
      transition: background 0.2s;
    }

    .match-row:hover {
      background: #f1f7fb;
    }

    .match-row.selected {
      background: #eaf4fa;
      outline: 1px solid #1976a3;
    }

    /* 依日期分欄 */
    .vertical-date-columns {
      display: grid;
      grid-template-columns: repeat(var(--date-cols, 1), minmax(0, 1fr));
      gap: 18px;
      align-items: start;
      width: 100%;
    }

    .vertical-date-col {
      min-width: 0;
      padding: 14px 14px 4px;
      border: 1px solid #e1e8ef;
      border-radius: 14px;
      background: #fafcfe;
    }

    .vertical-date-heading {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 8px;
      margin-bottom: 14px;
      padding-bottom: 10px;
      border-bottom: 2px solid #e3eaf0;
    }

    .vertical-date-title {
      font-size: 18px;
      font-weight: 800;
      color: #ffffff;
      background: #176b9c;
      padding: 4px 12px;
      border-radius: 8px;
    }

    .vertical-date-sub {
      font-size: 12px;
      color: #6b7c8f;
      flex: 1;
      min-width: 120px;
    }

    .vertical-date-count {
      font-size: 12px;
      font-weight: 700;
      color: #176b9c;
      background: #e8f3fa;
      padding: 3px 9px;
      border-radius: 999px;
    }

    .vertical-date-col .vertical-time-group {
      grid-template-columns: 58px minmax(0, 1fr);
      gap: 14px;
    }

    .vertical-date-col .vertical-time-label {
      font-size: 14px;
    }

    .vertical-date-col .vertical-time-group:not(:last-child)::before {
      left: 78px;
    }

    .vertical-date-col .vertical-match-area {
      grid-template-columns: repeat(auto-fit, minmax(190px, 1fr));
    }

    /* 平板以下：兩天上下排列 */
    @media (max-width: 900px) {
      .vertical-date-columns {
        grid-template-columns: 1fr;
      }
    }

    /* 手機版 */
    @media (max-width: 600px) {
      .vertical-date-switcher {
        gap: 8px;
      }

      .vertical-date-btn {
        flex: 1;
        padding: 10px 12px;
      }

      .vertical-time-group {
        grid-template-columns: 61px minmax(0, 1fr);
        gap: 12px;
        padding-bottom: 22px;
      }

      .vertical-time-label {
        font-size: 13px;
      }

      .vertical-time-label::after {
        right: -19px;
        width: 9px;
        height: 9px;
      }

      .vertical-time-group:not(:last-child)::before {
        left: 79px;
      }

      .vertical-match-area {
        grid-template-columns: 1fr;
        gap: 9px;
      }

      .vertical-date-col {
        padding: 12px 10px 2px;
      }

      .vertical-date-col .vertical-time-group {
        grid-template-columns: 52px minmax(0, 1fr);
        gap: 12px;
      }

      .vertical-date-col .vertical-time-group:not(:last-child)::before {
        left: 70px;
      }

      .vertical-date-col .vertical-match-area {
        grid-template-columns: 1fr;
      }

      .vertical-match-card {
        padding: 12px;
      }

      .vertical-match-teams {
        font-size: 15px;
      }
    }
  `;

  document.head.appendChild(style);
}


// =====================================================
// 初始化
// =====================================================

window.addEventListener("DOMContentLoaded", () => {
  injectTimelineStyles();

  // 主分頁切換
  document.querySelectorAll(".page-tab-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const targetId = btn.dataset.page;

      document.querySelectorAll(".page-tab-btn").forEach((b) => {
        b.classList.toggle("active", b === btn);
      });

      document.querySelectorAll(".page-section").forEach((section) => {
        section.classList.toggle("active", section.id === targetId);
      });
    });
  });

  // 球類切換
  document.querySelectorAll(".sport-tab").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.sport = btn.dataset.sport;
      state.stage = "ALL";
      state.venue = "ALL";
      state.selectedMatch = null;

      document.querySelectorAll(".sport-tab").forEach((b) => {
        b.classList.toggle("active", b.dataset.sport === state.sport);
      });

      populateDropdowns();
      updateDateButtons();
      updateSportLocationBanner();
      applyFilters();
      setSelectedMatch(null);
    });
  });

  // 階段篩選
  const stageSelect = document.getElementById("stage-select");

  if (stageSelect) {
    stageSelect.addEventListener("change", (event) => {
      state.stage = event.target.value;
      applyFilters();
    });
  }

  // 場地篩選
  const venueSelect = document.getElementById("venue-select");

  if (venueSelect) {
    venueSelect.addEventListener("change", (event) => {
      state.venue = event.target.value;
      applyFilters();
    });
  }

  // 隊伍搜尋
  const teamSearch = document.getElementById("team-search");

  if (teamSearch) {
    teamSearch.addEventListener("input", (event) => {
      state.keyword = event.target.value.trim().toLowerCase();
      applyFilters();
    });
  }

  // 關閉詳細資訊
  const detailClose = document.getElementById("detail-close");

  if (detailClose) {
    detailClose.addEventListener("click", () => {
      setSelectedMatch(null);
    });
  }

  // 初始化日期與場地
  populateDropdowns();
  updateDateButtons();
  updateSportLocationBanner();

  // 建立直式時間軸容器
  initVerticalTimeline();

  applyFilters();
});


// =====================================================
// 日期切換按鈕
// =====================================================

function updateDateButtons() {
  const holder = document.getElementById("timeline-canvas-holder");

  if (!holder) return;

  let toolbar = document.getElementById("vertical-date-switcher");

  if (!toolbar) {
    toolbar = document.createElement("div");
    toolbar.id = "vertical-date-switcher";
    toolbar.className = "vertical-date-switcher";

    holder.parentNode.insertBefore(toolbar, holder);
  }

  const dates = Array.from(
    new Set(
      ALL_DATA
        .filter((match) => match.sport === state.sport)
        .map((match) => match.date)
    )
  ).sort((a, b) => getDateNumber(a) - getDateNumber(b));

  // 若原本選取的日期不屬於目前球類，切換至第一個日期
  if (state.date !== "ALL" && !dates.includes(state.date)) {
    state.date = dates[0] || "ALL";
  }

  // 第一次進入時預設顯示第一天
  if (state.date === "ALL" && dates.length > 0) {
    state.date = dates[0];
  }

  toolbar.innerHTML = "";

  dates.forEach((date, index) => {
    const button = document.createElement("button");

    button.className =
      "vertical-date-btn" +
      (state.date === date ? " active" : "");

    button.textContent = date;
    button.type = "button";

    button.addEventListener("click", () => {
      state.date = date;
      state.selectedMatch = null;

      updateDateButtons();
      applyFilters();
      setSelectedMatch(null);
    });

    toolbar.appendChild(button);
  });
}


// =====================================================
// 更新運動項目場地說明
// =====================================================

function updateSportLocationBanner() {
  const summary = SPORT_LOCATION_SUMMARY[state.sport] || "";
  const desc = document.getElementById("timeline-location-desc");

  if (desc) {
    desc.textContent =
      `${summary}；時間由上往下排列，同一時段的不同場地賽事會並列顯示。點擊賽事卡片可查看完整資訊。`;
  }
}


// =====================================================
// 下拉選單
// =====================================================

function populateDropdowns() {
  const sportItems = ALL_DATA.filter(
    (match) => match.sport === state.sport
  );

  const stages = Array.from(
    new Set(sportItems.map((match) => match.stage))
  );

  const venues = Array.from(
    new Set(sportItems.map((match) => match.venue))
  );

  const stageSelect = document.getElementById("stage-select");

  if (stageSelect) {
    stageSelect.innerHTML =
      `<option value="ALL">全部賽事階段</option>`;

    stages.forEach((stage) => {
      const option = document.createElement("option");
      option.value = stage;
      option.textContent = stage;
      stageSelect.appendChild(option);
    });

    stageSelect.value = "ALL";
  }

  const venueSelect = document.getElementById("venue-select");

  if (venueSelect) {
    venueSelect.innerHTML =
      `<option value="ALL">全部場地</option>`;

    venues.forEach((venue) => {
      const option = document.createElement("option");
      option.value = venue;
      option.textContent = venue;
      venueSelect.appendChild(option);
    });

    venueSelect.value = "ALL";
  }
}


// =====================================================
// 篩選賽程
// =====================================================

function applyFilters() {
  allSportMatches = ALL_DATA.filter(
    (match) => match.sport === state.sport
  );

  filteredMatches = allSportMatches.filter((match) => {
    // 日期
    if (state.date !== "ALL" && match.date !== state.date) {
      return false;
    }

    // 階段
    if (state.stage !== "ALL" && match.stage !== state.stage) {
      return false;
    }

    // 場地
    if (state.venue !== "ALL" && match.venue !== state.venue) {
      return false;
    }

    // 關鍵字
    if (state.keyword) {
      const text = [
        match.teamA,
        match.teamB,
        match.venue,
        match.location,
        match.stage,
        match.time,
        match.date,
        match.sport
      ].join(" ").toLowerCase();

      if (!text.includes(state.keyword)) {
        return false;
      }
    }

    return true;
  });

  // 依日期及開始時間排序
  filteredMatches.sort(sortMatches);

  // 若目前選取的賽事已被篩選掉，清除詳細資訊
  if (
    state.selectedMatch &&
    !filteredMatches.includes(state.selectedMatch)
  ) {
    setSelectedMatch(null);
  }

  // 更新統計數據
  const uniqueVenues = new Set(
    filteredMatches.map((match) => match.venue)
  );

  const sportKpi = document.getElementById("kpi-sport");
  const countKpi = document.getElementById("kpi-count");
  const venuesKpi = document.getElementById("kpi-venues");
  const listCounter = document.getElementById("list-counter");

  if (sportKpi) sportKpi.textContent = state.sport;

  if (countKpi) {
    countKpi.textContent = filteredMatches.length;
  }

  if (venuesKpi) {
    venuesKpi.textContent = uniqueVenues.size;
  }

  if (listCounter) {
    listCounter.textContent =
      `顯示 ${filteredMatches.length} / ${allSportMatches.filter(
        (match) => state.date === "ALL" || match.date === state.date
      ).length} 筆`;
  }

  renderVerticalTimeline();
  renderScheduleList();
}


// =====================================================
// 建立直式時間軸
// =====================================================

function initVerticalTimeline() {
  const holder = document.getElementById("timeline-canvas-holder");

  if (!holder) return;

  // 移除舊的 p5 Canvas
  holder.innerHTML = "";

  // 隱藏舊的左右滑動按鈕
  const leftButton = document.getElementById("scroll-left-btn");
  const rightButton = document.getElementById("scroll-right-btn");

  if (leftButton) leftButton.style.display = "none";
  if (rightButton) rightButton.style.display = "none";

  const timeline = document.createElement("div");
  timeline.id = "vertical-timeline";
  timeline.className = "vertical-timeline";

  holder.appendChild(timeline);
}


// =====================================================
// 繪製直式時間軸
// =====================================================

function renderVerticalTimeline() {
  const timeline = document.getElementById("vertical-timeline");

  if (!timeline) return;

  timeline.innerHTML = "";

  if (filteredMatches.length === 0) {
    timeline.innerHTML = `
      <div class="vertical-empty">
        查無符合條件的賽程資料
      </div>
    `;
    return;
  }

  // 先依日期分開（12/5、12/6 各自獨立一欄，不混在一起）
  const dateGroups = new Map();

  filteredMatches.forEach((match) => {
    if (!dateGroups.has(match.date)) {
      dateGroups.set(match.date, []);
    }

    dateGroups.get(match.date).push(match);
  });

  const sortedDates = Array.from(dateGroups.keys()).sort(
    (a, b) => getDateNumber(a) - getDateNumber(b)
  );

  const columns = document.createElement("div");
  columns.className = "vertical-date-columns";
  columns.style.setProperty("--date-cols", sortedDates.length);

  sortedDates.forEach((date) => {
    const dayMatches = dateGroups.get(date);

    const column = document.createElement("div");
    column.className = "vertical-date-col";

    // 日期標題
    const heading = document.createElement("div");
    heading.className = "vertical-date-heading";
    heading.innerHTML = `
      <span class="vertical-date-title">${escapeHtml(date)}</span>
      <span class="vertical-date-sub">${escapeHtml(dayMatches[0].location || "")}</span>
      <span class="vertical-date-count">${dayMatches.length} 場</span>
    `;
    column.appendChild(heading);

    // 該日依開始時間分組
    const timeGroups = new Map();

    dayMatches.forEach((match) => {
      if (!timeGroups.has(match.time)) {
        timeGroups.set(match.time, []);
      }

      timeGroups.get(match.time).push(match);
    });

    const sortedTimes = Array.from(timeGroups.keys()).sort(
      (a, b) => timeToMinutes(a) - timeToMinutes(b)
    );

    sortedTimes.forEach((time) => {
      const matches = timeGroups.get(time);

      const group = document.createElement("div");
      group.className = "vertical-time-group";

      // 左側時間
      const timeLabel = document.createElement("div");
      timeLabel.className = "vertical-time-label";
      timeLabel.textContent = time;

      // 右側賽事卡片容器
      const matchArea = document.createElement("div");
      matchArea.className = "vertical-match-area";

      matches.forEach((match) => {
        const card = document.createElement("button");

        const type = match.type || "prelim";

        card.type = "button";
        card.className = `vertical-match-card ${type}${match.status === "cancelled" ? " cancelled" : ""}`;

        if (state.selectedMatch === match) {
          card.classList.add("selected");
        }

        const endTime = formatEndTime(match);

        card.innerHTML = `
          <div class="vertical-match-top">
            ${statusBadgeHtml(match)}
            <span class="vertical-match-stage">
              ${escapeHtml(match.stage)}
            </span>

            <span class="vertical-match-time">
              ${escapeHtml(match.time)}
              ${endTime ? `－${escapeHtml(endTime)}` : ""}
            </span>
          </div>

          ${
            match.result
              ? resultHtml(match)
              : `<div class="vertical-match-teams">${escapeHtml(formatFullTitle(match))}</div>`
          }
          ${statusNoteHtml(match)}

          <div class="vertical-match-info">
            <span class="vertical-match-tag">
              ${escapeHtml(match.venue)}
            </span>
          </div>
        `;

        card.addEventListener("click", () => {
          setSelectedMatch(match);
          renderVerticalTimeline();
          renderScheduleList();
        });

        matchArea.appendChild(card);
      });

      group.appendChild(timeLabel);
      group.appendChild(matchArea);

      column.appendChild(group);
    });

    columns.appendChild(column);
  });

  timeline.appendChild(columns);
}


// =====================================================
// 賽事詳細資訊
// =====================================================

function setSelectedMatch(match) {
  if (!match || state.selectedMatch === match) {
    state.selectedMatch = null;
  } else {
    state.selectedMatch = match;
  }

  const box = document.getElementById("selected-detail");

  if (!box) return;

  if (!state.selectedMatch) {
    box.classList.remove("show");
    return;
  }

  const selected = state.selectedMatch;

  const detailMeta = document.getElementById("detail-meta");
  const detailTitle = document.getElementById("detail-title");

  if (detailMeta) {
    detailMeta.textContent =
      `日期：${selected.date} ｜ ` +
      `場地：${selected.location} ｜ ` +
      `球類：${selected.sport} ｜ ` +
      `階段：${selected.stage} ｜ ` +
      `時間：${selected.time} ｜ ` +
      `場區：${selected.venue}` +
      statusText(selected);
  }

  if (detailTitle) {
    detailTitle.textContent = formatFullTitle(selected);
  }

  box.classList.add("show");

  renderVerticalTimeline();
  renderScheduleList();
}


// =====================================================
// 下方完整賽程列表
// =====================================================

function renderScheduleList() {
  const container = document.getElementById("schedule-list");

  if (!container) return;

  container.innerHTML = "";

  if (filteredMatches.length === 0) {
    container.innerHTML = `
      <div class="empty-schedule">
        查無符合條件的賽程資料
      </div>
    `;
    return;
  }

  let currentDate = null;

  filteredMatches.forEach((match) => {
    // 日期標題
    if (match.date !== currentDate) {
      currentDate = match.date;

      const dateTitle = document.createElement("div");
      dateTitle.className = "stage-group-title";
      dateTitle.textContent = `${currentDate} 賽程`;

      container.appendChild(dateTitle);
    }

    const row = document.createElement("div");

    row.className = `match-row ${match.type || "prelim"}${match.status === "cancelled" ? " cancelled" : ""}`;

    if (state.selectedMatch === match) {
      row.classList.add("selected");
    }

    const badges = document.createElement("div");
    badges.className = "match-badges";

    badges.innerHTML = `
      <span class="badge-time">
        ${escapeHtml(match.time)}
      </span>

      <span class="badge-location">
        ${escapeHtml(match.location)}
      </span>

      <span class="badge-venue">
        ${escapeHtml(match.venue)}
      </span>

      <span class="badge-date">
        ${escapeHtml(match.stage)}
      </span>

      ${statusBadgeHtml(match)}
    `;

    const teams = document.createElement("div");
    teams.className = "match-teams";
    teams.innerHTML =
      (match.result ? resultHtml(match) : escapeHtml(formatFullTitle(match))) +
      statusNoteHtml(match);

    row.appendChild(badges);
    row.appendChild(teams);

    row.addEventListener("click", () => {
      setSelectedMatch(match);
    });

    container.appendChild(row);
  });
}


// =====================================================
// 目前賽程（不分球類，置頂）
// 依「現在時間」顯示所有球類正在進行的賽事；
// 若目前沒有比賽，顯示接下來最近一個時段的賽事。
// 測試用：網址加上 ?now=2026-12-05T09:30 可模擬時間
// =====================================================

const EVENT_YEAR = 2026;
const NOW_REFRESH_MS = 30 * 1000;

function getNow() {
  const param = new URLSearchParams(window.location.search).get("now");

  if (param) {
    const fake = new Date(param);
    if (!isNaN(fake.getTime())) return fake;
  }

  return new Date();
}

function getMatchStart(match) {
  const m = String(match.date || "").match(/(\d{1,2})\/(\d{1,2})/);
  if (!m || !match.time || !match.time.includes(":")) return null;

  const [h, min] = match.time.split(":").map(Number);
  return new Date(EVENT_YEAR, Number(m[1]) - 1, Number(m[2]), h, min, 0);
}

function getMatchEnd(match) {
  const start = getMatchStart(match);
  if (!start) return null;

  return new Date(start.getTime() + (Number(match.duration) || 50) * 60000);
}

const SPORT_ICONS = {
  籃球: { icon: "🏀", cls: "basketball" },
  排球: { icon: "🏐", cls: "volleyball" },
  羽球: { icon: "🏸", cls: "badminton" }
};

function buildNowCard(match, isLive) {
  const sportInfo = SPORT_ICONS[match.sport] || { icon: "🏅", cls: "other" };
  const endTime = formatEndTime(match);

  return `
    <div class="now-card ${escapeHtml(match.type || "prelim")} ${isLive ? "live" : ""}">
      <div class="now-card-icon ${sportInfo.cls}" title="${escapeHtml(match.sport)}" aria-hidden="true">${sportInfo.icon}</div>
      <div class="now-card-top">
        ${isLive ? `<span class="now-tag live">進行中</span>` : ""}
        ${statusBadgeHtml(match)}
        <span class="now-tag sport ${sportInfo.cls}"><span class="now-sport-icon" aria-hidden="true">${sportInfo.icon}</span>${escapeHtml(match.sport)}</span>
        <span class="now-tag stage">${escapeHtml(match.stage)}</span>
        <span class="now-tag time">${escapeHtml(match.date)} ${escapeHtml(match.time)}${endTime ? `－${escapeHtml(endTime)}` : ""}</span>
      </div>
      <div class="now-teams">${escapeHtml(formatFullTitle(match))}</div>
      <div class="now-meta">${escapeHtml(match.venue)}｜${escapeHtml(match.location)}</div>
      ${statusNoteHtml(match)}
    </div>
  `;
}

function renderCurrentSchedule() {
  const content = document.getElementById("now-content");
  if (!content) return;

  const now = getNow();
  const desc = document.getElementById("now-desc");
  const dot = document.getElementById("now-live-dot");
  const clock = document.getElementById("now-clock");

  if (clock) {
    clock.textContent =
      `更新時間 ${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
  }

  const timed = ALL_DATA
    .map((match) => ({ match, start: getMatchStart(match), end: getMatchEnd(match) }))
    .filter(
      (item) =>
        item.start &&
        item.end &&
        item.match.status !== "cancelled" &&
        !item.match.result &&
        !item.match.finished
    );

  const sportOrder = ["籃球", "排球", "羽球"];
  const bySport = (a, b) =>
    sportOrder.indexOf(a.match.sport) - sportOrder.indexOf(b.match.sport) ||
    a.start - b.start ||
    String(a.match.venue).localeCompare(String(b.match.venue), "zh-Hant");

  // 進行中
  const live = timed
    .filter((item) => item.start <= now && now < item.end)
    .sort(bySport);

  // 接下來最近的時段（全部球類中，開賽時間最早且尚未開始）
  const upcoming = timed
    .filter((item) => item.start > now)
    .sort((a, b) => a.start - b.start);

  let html = "";

  if (live.length > 0) {
    if (dot) dot.classList.remove("idle");
    if (desc) desc.textContent = `目前共有 ${live.length} 場比賽正在進行（所有球類）。`;

    html += `<div class="now-grid">${live.map((i) => buildNowCard(i.match, true)).join("")}</div>`;

    if (upcoming.length > 0) {
      const nextStart = upcoming[0].start.getTime();
      const next = upcoming.filter((i) => i.start.getTime() === nextStart).sort(bySport);

      html += `<div class="now-section-label">下一時段 ${escapeHtml(next[0].match.time)} 開賽</div>`;
      html += `<div class="now-grid">${next.map((i) => buildNowCard(i.match, false)).join("")}</div>`;
    }
  } else if (upcoming.length > 0) {
    if (dot) dot.classList.add("idle");

    const nextStart = upcoming[0].start.getTime();
    const next = upcoming.filter((i) => i.start.getTime() === nextStart).sort(bySport);
    const first = next[0].match;

    if (desc) desc.textContent = "目前沒有進行中的比賽。";

    html += `<div class="now-empty">目前沒有進行中的比賽</div>`;
    html += `<div class="now-section-label">最近一場：${escapeHtml(first.date)} ${escapeHtml(first.time)} 開賽</div>`;
    html += `<div class="now-grid">${next.map((i) => buildNowCard(i.match, false)).join("")}</div>`;
  } else {
    if (dot) dot.classList.add("idle");
    if (desc) desc.textContent = "本屆賽事已全部結束。";

    html += `<div class="now-empty">本屆賽事已全部結束，感謝各校參與！</div>`;
  }

  content.innerHTML = html;
}

window.addEventListener("DOMContentLoaded", () => {
  renderCurrentSchedule();
  setInterval(renderCurrentSchedule, NOW_REFRESH_MS);
});


// =====================================================
// 置頂公告與異動摘要
// =====================================================

function renderLiveNotices() {
  const box = document.getElementById("live-notice");
  if (!box) return;

  const notices = (window.LIVE_NOTICES || []).filter(Boolean);

  const chipDefs = [
    ["delayed", "延後／調整", "delayed"],
    ["changed", "異動", "changed"],
    ["cancelled", "取消", "cancelled"],
    ["added", "加賽", "added"]
  ];

  const chips = chipDefs
    .map(([status, text, cls]) => {
      const n = ALL_DATA.filter((m) => m.status === status).length;
      return n ? `<span class="live-badge ${cls}">${text} ${n} 場</span>` : "";
    })
    .join("");

  const showCheck =
    new URLSearchParams(window.location.search).has("check") && liveWarnings.length > 0;

  if (!notices.length && !chips && !showCheck) {
    box.hidden = true;
    box.innerHTML = "";
    return;
  }

  const updatedAt = window.LIVE_UPDATED_AT
    ? `<span class="live-notice-time">更新於 ${escapeHtml(window.LIVE_UPDATED_AT)}</span>`
    : "";

  box.innerHTML = `
    <div class="live-notice-head">📢 大會公告 ${updatedAt}</div>
    ${notices.length ? `<ul class="live-notice-list">${notices.map((n) => `<li>${escapeHtml(n)}</li>`).join("")}</ul>` : ""}
    ${chips ? `<div class="live-notice-chips">${chips}<span class="live-notice-hint">賽程已依最新異動調整，卡片上有標示。</span></div>` : ""}
    ${showCheck ? `<div class="live-warn"><strong>設定檢查（只有加 ?check 才看得到）：</strong><ul>${liveWarnings.map((w) => `<li>${escapeHtml(w)}</li>`).join("")}</ul></div>` : ""}
  `;

  box.hidden = false;
}

// =====================================================
// 冠亞季軍頁（資料來自 liveUpdates.js 的 window.LIVE_PODIUM）
// =====================================================

const PODIUM_SECTIONS = [
  { key: "籃球", title: "籃球", icon: "🏀", cls: "basketball" },
  { key: "女排", title: "排球・女排", icon: "🏐", cls: "volleyball" },
  { key: "男排", title: "排球・男排", icon: "🏐", cls: "volleyball" },
  { key: "羽球", title: "羽球", icon: "🏸", cls: "badminton" }
];

function renderPodium() {
  const grid = document.getElementById("podium-content");
  if (!grid) return;

  const data = window.LIVE_PODIUM || {};
  let announced = 0;

  grid.innerHTML = PODIUM_SECTIONS.map((sec) => {
    const p = data[sec.key] || {};

    const row = (cls, medal, rank, name) => {
      const text = String(name || "").trim();
      if (text) announced++;

      return `
        <div class="podium-row ${cls}">
          <span class="podium-medal" aria-hidden="true">${medal}</span>
          <span class="podium-rank">${rank}</span>
          <span class="podium-team ${text ? "" : "pending"}">${text ? escapeHtml(text) : "待公布"}</span>
        </div>
      `;
    };

    const fourth = String(p.fourth || "").trim();

    return `
      <section class="podium-card">
        <div class="podium-head">
          <span class="podium-sport-icon ${sec.cls}" aria-hidden="true">${sec.icon}</span>
          <h3 class="podium-title">${escapeHtml(sec.title)}</h3>
        </div>
        <div class="podium-rows">
          ${row("gold", "🥇", "冠軍", p.champion)}
          ${row("silver", "🥈", "亞軍", p.runnerUp)}
          ${row("bronze", "🥉", "季軍", p.third)}
          ${fourth ? row("fourth", "🏅", "殿軍", fourth) : ""}
        </div>
      </section>
    `;
  }).join("");

  const desc = document.getElementById("podium-desc");

  if (desc) {
    desc.textContent = announced > 0
      ? "名次依各項賽事結果公布，尚未結束的項目顯示「待公布」。"
      : "各球類賽事結束後，名次會在這裡公布。";
  }
}

function refreshLiveView() {
  rebuildAllData();

  const prevStage = state.stage;
  const prevVenue = state.venue;

  populateDropdowns();

  const stageSelect = document.getElementById("stage-select");
  const venueSelect = document.getElementById("venue-select");

  if (stageSelect && Array.from(stageSelect.options).some((o) => o.value === prevStage)) {
    stageSelect.value = prevStage;
    state.stage = prevStage;
  } else {
    state.stage = "ALL";
  }

  if (venueSelect && Array.from(venueSelect.options).some((o) => o.value === prevVenue)) {
    venueSelect.value = prevVenue;
    state.venue = prevVenue;
  } else {
    state.venue = "ALL";
  }

  state.selectedMatch = null;
  setSelectedMatch(null);

  updateDateButtons();
  applyFilters();
  renderCurrentSchedule();
  renderLiveNotices();
  renderPodium();
}

// 每分鐘檢查 liveUpdates.js 是否有更新（觀眾不用重新整理）
// 注意：直接用檔案開啟（file://）或讀取失敗時會自動略過，不影響網頁
const LIVE_POLL_MS = 60 * 1000;
let lastLiveConfigText = null;

async function pollLiveUpdates() {
  try {
    const res = await fetch("liveUpdates.js?_=" + Date.now(), { cache: "no-store" });
    if (!res.ok) return;

    const text = await res.text();
    if (text === lastLiveConfigText) return;

    const prev = {
      updates: window.LIVE_UPDATES,
      notices: window.LIVE_NOTICES,
      updatedAt: window.LIVE_UPDATED_AT,
      podium: window.LIVE_PODIUM
    };

    window.LIVE_UPDATES = [];
    window.LIVE_NOTICES = [];
    window.LIVE_UPDATED_AT = "";
    window.LIVE_PODIUM = {};

    try {
      new Function(text)();
    } catch (err) {
      // 設定檔寫錯時，保留原本內容，網頁不會壞掉
      window.LIVE_UPDATES = prev.updates;
      window.LIVE_NOTICES = prev.notices;
      window.LIVE_UPDATED_AT = prev.updatedAt;
      window.LIVE_PODIUM = prev.podium;
      console.warn("[liveUpdates] 設定檔語法有誤，已沿用上一版：", err);
      return;
    }

    const firstTime = lastLiveConfigText === null;
    lastLiveConfigText = text;

    refreshLiveView();
  } catch (err) {
    // 讀取失敗就略過
  }
}

window.addEventListener("DOMContentLoaded", () => {
  renderLiveNotices();
  renderPodium();
  pollLiveUpdates();
  setInterval(pollLiveUpdates, LIVE_POLL_MS);
});
