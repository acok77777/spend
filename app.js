
/* =========================================
   나의 소비 지출 표
   쉼표 금액 표시 + 양방향 예산 자동 계산
========================================= */

const STORAGE_KEY = "my-spending-challenges-v1";
const PAGE_SIZE = 10;

let challenges = [];
let currentPage = 1;
let currentChallengeId = null;
let midnightTimer = null;
let lastEditedBudgetField = "target";

const homeView = document.getElementById("homeView");
const editorView = document.getElementById("editorView");
const detailView = document.getElementById("detailView");

const challengeList = document.getElementById("challengeList");
const pagination = document.getElementById("pagination");
const challengeForm = document.getElementById("challengeForm");

const challengeIdInput = document.getElementById("challengeId");
const challengeNameInput = document.getElementById("challengeName");
const startDateInput = document.getElementById("startDate");
const endDateInput = document.getElementById("endDate");
const targetAmountInput = document.getElementById("targetAmount");
const dailyBudgetInput = document.getElementById("dailyBudget");
const dailyRows = document.getElementById("dailyRows");


/* =========================================
   공통 금액 함수
========================================= */

// 쉼표와 기타 문자를 제거하고 숫자로 변환
function parseMoney(value) {
  const cleaned = String(value ?? "")
    .replace(/,/g, "")
    .replace(/[^0-9.-]/g, "");

  return Number(cleaned) || 0;
}

// 숫자에 천 단위 쉼표 표시
function formatNumber(value) {
  return Math.round(Number(value) || 0).toLocaleString("ko-KR");
}

// 원 단위 표시
function formatMoney(value) {
  return formatNumber(value) + "원";
}

// 입력 중 자동 쉼표 표시
function bindCommaInput(input) {
  input.addEventListener("input", () => {
    const digits = input.value.replace(/[^0-9]/g, "");

    input.value = digits
      ? Number(digits).toLocaleString("ko-KR")
      : "";
  });
}

// 목표 금액과 하루 예산에 쉼표 기능 적용
bindCommaInput(targetAmountInput);
bindCommaInput(dailyBudgetInput);


/* =========================================
   날짜 함수
========================================= */

function formatDate(dateString) {
  const date = new Date(dateString + "T00:00:00");

  return `${date.getFullYear()}.${String(
    date.getMonth() + 1
  ).padStart(2, "0")}.${String(
    date.getDate()
  ).padStart(2, "0")}`;
}

function formatShortDate(dateString) {
  const date = new Date(dateString + "T00:00:00");

  return `${date.getMonth() + 1}/${String(
    date.getDate()
  ).padStart(2, "0")}`;
}

function getTodayString() {
  const now = new Date();

  return `${now.getFullYear()}-${String(
    now.getMonth() + 1
  ).padStart(2, "0")}-${String(
    now.getDate()
  ).padStart(2, "0")}`;
}

// 시작일과 종료일 모두 포함
function getDateCount(startDate, endDate) {
  const start = new Date(startDate + "T00:00:00");
  const end = new Date(endDate + "T00:00:00");

  return Math.floor(
    (
      Date.UTC(end.getFullYear(), end.getMonth(), end.getDate()) -
      Date.UTC(start.getFullYear(), start.getMonth(), start.getDate())
    ) / 86400000
  ) + 1;
}

function createId() {
  return Date.now().toString() +
    Math.random().toString(36).slice(2, 8);
}


/* =========================================
   양방향 예산 자동 계산
========================================= */

function updateBudgetFields(changedField) {
  const startDate = startDateInput.value;
  const endDate = endDateInput.value;

  if (!startDate || !endDate || endDate < startDate) {
    return;
  }

  const totalDays = getDateCount(startDate, endDate);

  if (totalDays <= 0) return;

  if (changedField === "target") {
    const target = parseMoney(targetAmountInput.value);

    if (target > 0) {
      dailyBudgetInput.value = formatNumber(
        Math.floor(target / totalDays)
      );
    } else {
      dailyBudgetInput.value = "";
    }
  }

  if (changedField === "daily") {
    const daily = parseMoney(dailyBudgetInput.value);

    if (daily > 0) {
      targetAmountInput.value = formatNumber(
        daily * totalDays
      );
    } else {
      targetAmountInput.value = "";
    }
  }
}

// 목표 금액을 입력하면 하루 예산 계산
targetAmountInput.addEventListener("input", () => {
  lastEditedBudgetField = "target";
  updateBudgetFields("target");
});

// 하루 예산을 입력하면 목표 금액 계산
dailyBudgetInput.addEventListener("input", () => {
  lastEditedBudgetField = "daily";
  updateBudgetFields("daily");
});

// 기간 변경 시 마지막으로 입력한 항목을 기준으로 재계산
startDateInput.addEventListener("change", () => {
  updateBudgetFields(lastEditedBudgetField);
});

endDateInput.addEventListener("change", () => {
  updateBudgetFields(lastEditedBudgetField);
});


/* =========================================
   저장 및 불러오기
========================================= */

function saveData() {
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(challenges)
    );
  } catch (error) {
    console.error("저장 오류:", error);
    alert("데이터 저장에 실패했습니다.");
  }
}

function loadData() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);

    challenges = saved ? JSON.parse(saved) : [];

    if (!Array.isArray(challenges)) {
      challenges = [];
    }

    challenges.forEach(challenge => {
      if (!challenge.spends) {
        challenge.spends = {};
      }

      challenge.targetAmount = parseMoney(
        challenge.targetAmount
      );

      challenge.dailyBudget = parseMoney(
        challenge.dailyBudget
      );

      Object.keys(challenge.spends).forEach(date => {
        challenge.spends[date] = parseMoney(
          challenge.spends[date]
        );
      });
    });

  } catch (error) {
    console.error("데이터 불러오기 오류:", error);
    challenges = [];
  }
}


/* =========================================
   화면 전환
========================================= */

function showView(view) {
  homeView.classList.add("hidden");
  editorView.classList.add("hidden");
  detailView.classList.add("hidden");

  view.classList.remove("hidden");

  window.scrollTo({
    top: 0,
    behavior: "smooth"
  });
}


/* =========================================
   새 도전 만들기
========================================= */

function openNewChallenge() {
  challengeForm.reset();

  challengeIdInput.value = "";

  lastEditedBudgetField = "target";

  document.getElementById("editorTitle").textContent =
    "새로운 소비 도전";

  showView(editorView);
}

document.getElementById("newChallengeBtn").addEventListener(
  "click",
  openNewChallenge
);

document.getElementById("cancelEditBtn").addEventListener(
  "click",
  () => {
    showView(homeView);
    renderChallengeList();
  }
);


/* =========================================
   도전 저장 및 수정
========================================= */

challengeForm.addEventListener("submit", event => {
  event.preventDefault();

  const id = challengeIdInput.value;
  const name = challengeNameInput.value.trim();
  const startDate = startDateInput.value;
  const endDate = endDateInput.value;

  let targetAmount = parseMoney(
    targetAmountInput.value
  );

  let dailyBudget = parseMoney(
    dailyBudgetInput.value
  );

  if (!name || !startDate || !endDate) {
    alert("도전 이름과 시작일, 종료일을 입력해 주세요.");
    return;
  }

  if (endDate < startDate) {
    alert("종료 날짜는 시작 날짜보다 빠를 수 없습니다.");
    return;
  }

  const totalDays = getDateCount(
    startDate,
    endDate
  );

  if (totalDays <= 0) {
    alert("도전 기간을 확인해 주세요.");
    return;
  }

  const hasTarget =
    targetAmountInput.value.trim() !== "" &&
    targetAmount > 0;

  const hasDaily =
    dailyBudgetInput.value.trim() !== "" &&
    dailyBudget > 0;

  if (!hasTarget && !hasDaily) {
    alert("목표 금액 또는 하루 예산 중 하나를 입력해 주세요.");
    return;
  }

  if (lastEditedBudgetField === "daily" && hasDaily) {
    targetAmount = dailyBudget * totalDays;

    targetAmountInput.value = formatNumber(
      targetAmount
    );

  } else if (hasTarget) {
    dailyBudget = Math.floor(
      targetAmount / totalDays
    );

    dailyBudgetInput.value = formatNumber(
      dailyBudget
    );

  } else {
    targetAmount = dailyBudget * totalDays;

    targetAmountInput.value = formatNumber(
      targetAmount
    );
  }

  if (dailyBudget <= 0 || targetAmount <= 0) {
    alert("금액을 확인해 주세요.");
    return;
  }

  const existing = challenges.find(
    item => item.id === id
  );

  const challenge = {
    id: id || createId(),
    name,
    startDate,
    endDate,
    targetAmount,
    dailyBudget,

    // 기존 지출 기록 유지
    spends: existing
      ? { ...(existing.spends || {}) }
      : {}
  };

  if (existing) {
    challenges = challenges.map(item =>
      item.id === id ? challenge : item
    );
  } else {
    challenges.unshift(challenge);
  }

  saveData();

  currentPage = 1;

  showView(homeView);
  renderChallengeList();

  alert(
    existing
      ? "도전 내용이 수정되었습니다."
      : "새 도전이 저장되었습니다."
  );
});


/* =========================================
   도전 목록 계산
========================================= */

function getChallengeTotals(challenge) {
  const totalDays = getDateCount(
    challenge.startDate,
    challenge.endDate
  );

  const totalBudget =
    totalDays * challenge.dailyBudget;

  const totalSpent = Object.values(
    challenge.spends || {}
  ).reduce(
    (sum, value) => sum + parseMoney(value),
    0
  );

  return {
    totalBudget,
    totalSpent,
    savedAmount: totalBudget - totalSpent
  };
}


/* =========================================
   도전 목록 표시
========================================= */

function renderChallengeList() {
  challengeList.innerHTML = "";
  pagination.innerHTML = "";

  if (challenges.length === 0) {
    challengeList.innerHTML = `
      <div class="empty-message">
        <h3>아직 등록된 도전이 없어요 ♡</h3>
        <p>새 도전을 만들어 소비 관리를 시작해 보세요.</p>
      </div>`;

    return;
  }

  const totalPages = Math.ceil(
    challenges.length / PAGE_SIZE
  );

  currentPage = Math.min(
    currentPage,
    totalPages
  );

  const startIndex =
    (currentPage - 1) * PAGE_SIZE;

  const pageItems = challenges.slice(
    startIndex,
    startIndex + PAGE_SIZE
  );

  pageItems.forEach(challenge => {
    const totals = getChallengeTotals(challenge);

    const card = document.createElement("div");

    card.className = "challenge-card";
    card.dataset.id = challenge.id;
    card.tabIndex = 0;
    card.setAttribute("role", "button");

    const title = document.createElement("h3");
    title.textContent = "♡ " + challenge.name;

    const period = document.createElement("p");

    period.textContent =
      `${formatDate(challenge.startDate)} ~ ${formatDate(challenge.endDate)}`;

    const budget = document.createElement("p");

    budget.textContent =
      "총 예산: " + formatMoney(totals.totalBudget);

    const spent = document.createElement("p");

    spent.textContent =
      "총 지출: " + formatMoney(totals.totalSpent);

    const saved = document.createElement("p");

    saved.textContent =
      "절약 금액: " + formatMoney(totals.savedAmount);

    card.append(
      title,
      period,
      budget,
      spent,
      saved
    );

    challengeList.appendChild(card);
  });

  renderPagination(totalPages);
}


/* =========================================
   페이지 이동
========================================= */

function renderPagination(totalPages) {
  pagination.innerHTML = "";

  if (totalPages <= 1) return;

  const previous = document.createElement("button");

  previous.className = "secondary-btn";
  previous.textContent = "이전";
  previous.disabled = currentPage === 1;

  previous.addEventListener("click", () => {
    if (currentPage > 1) {
      currentPage--;
      renderChallengeList();
    }
  });

  pagination.appendChild(previous);

  for (let page = 1; page <= totalPages; page++) {
    const button = document.createElement("button");

    button.className =
      page === currentPage
        ? "primary-btn"
        : "secondary-btn";

    button.textContent = page;

    button.addEventListener("click", () => {
      currentPage = page;
      renderChallengeList();
    });

    pagination.appendChild(button);
  }

  const next = document.createElement("button");

  next.className = "secondary-btn";
  next.textContent = "다음";
  next.disabled = currentPage === totalPages;

  next.addEventListener("click", () => {
    if (currentPage < totalPages) {
      currentPage++;
      renderChallengeList();
    }
  });

  pagination.appendChild(next);
}


/* =========================================
   상세 화면
========================================= */

challengeList.addEventListener("click", event => {
  const card = event.target.closest(".challenge-card");

  if (card) {
    openDetail(card.dataset.id);
  }
});

challengeList.addEventListener("keydown", event => {
  if (
    event.key !== "Enter" &&
    event.key !== " "
  ) {
    return;
  }

  const card = event.target.closest(".challenge-card");

  if (!card) return;

  event.preventDefault();

  openDetail(card.dataset.id);
});

function openDetail(id) {
  const challenge = challenges.find(
    item => item.id === id
  );

  if (!challenge) return;

  currentChallengeId = id;

  document.getElementById("detailName").textContent =
    challenge.name;

  document.getElementById("detailPeriod").textContent =
    `${formatDate(challenge.startDate)} ~ ${formatDate(challenge.endDate)}`;

  renderDailyTable(challenge);

  showView(detailView);
}


/* =========================================
   날짜별 지출 표
========================================= */

function renderDailyTable(challenge) {
  dailyRows.innerHTML = "";

  const totalDays = getDateCount(
    challenge.startDate,
    challenge.endDate
  );

  let accumulatedSpent = 0;

  for (let i = 0; i < totalDays; i++) {
    const currentDate = new Date(
      challenge.startDate + "T00:00:00"
    );

    currentDate.setDate(
      currentDate.getDate() + i
    );

    const dateString = [
      currentDate.getFullYear(),
      String(currentDate.getMonth() + 1).padStart(2, "0"),
      String(currentDate.getDate()).padStart(2, "0")
    ].join("-");

    const dailySpent = parseMoney(
      challenge.spends[dateString] || 0
    );

    accumulatedSpent += dailySpent;

    const accumulatedBudget =
      challenge.dailyBudget * (i + 1);

    const savedAmount =
      accumulatedBudget - accumulatedSpent;

    const row = document.createElement("tr");

    // 날짜
    const dateCell = document.createElement("td");

    dateCell.textContent = formatDate(dateString);

    // 예산금 누적
    const budgetCell = document.createElement("td");

    budgetCell.textContent =
      formatMoney(accumulatedBudget);

    // 당일 지출 입력
    const spentCell = document.createElement("td");

    const spentInput = document.createElement("input");

    spentInput.type = "text";
    spentInput.inputMode = "numeric";
    spentInput.autocomplete = "off";
    spentInput.placeholder = "0";

    spentInput.value = dailySpent
      ? formatNumber(dailySpent)
      : "";

    spentInput.dataset.date = dateString;
    spentInput.className = "daily-spend-input";

    spentInput.setAttribute(
      "aria-label",
      dateString + " 당일 지출"
    );

    bindCommaInput(spentInput);

    spentCell.appendChild(spentInput);

    // 지출 누적
    const totalSpentCell = document.createElement("td");

    totalSpentCell.textContent =
      formatMoney(accumulatedSpent);

    // 절약 금액
    const savedCell = document.createElement("td");

    savedCell.textContent =
      formatMoney(savedAmount);

    if (savedAmount < 0) {
      savedCell.style.color = "#d47d84";
    }

    row.append(
      dateCell,
      budgetCell,
      spentCell,
      totalSpentCell,
      savedCell
    );

    dailyRows.appendChild(row);
  }

  updateSummary(challenge);
}


/* =========================================
   오늘까지 누적 계산
   시작 전 / 진행 중 / 종료 후 자동 기준
========================================= */

function getTodayTotals(challenge) {
  const today = getTodayString();

  // 표시 및 계산 기준 날짜 결정
  let displayDate;

  if (today < challenge.startDate) {
    // 도전 시작 전에는 시작일 기준
    displayDate = challenge.startDate;

  } else if (today > challenge.endDate) {
    // 도전 종료 후에는 종료일 기준
    displayDate = challenge.endDate;

  } else {
    // 도전 진행 중에는 오늘 날짜 기준
    displayDate = today;
  }

  // 시작일부터 기준 날짜까지의 날짜 수
  const elapsedDays = getDateCount(
    challenge.startDate,
    displayDate
  );

  // 기준 날짜까지 누적 예산
  const accumulatedBudget =
    elapsedDays * challenge.dailyBudget;

  // 기준 날짜까지 누적 지출
  let accumulatedSpent = 0;

  for (const [date, amount] of Object.entries(
    challenge.spends || {}
  )) {
    if (
      date >= challenge.startDate &&
      date <= displayDate
    ) {
      accumulatedSpent += parseMoney(amount);
    }
  }

  return {
    today: displayDate,
    accumulatedBudget,
    accumulatedSpent,
    accumulatedSaved:
      accumulatedBudget - accumulatedSpent
  };
}


/* =========================================
   요약 카드
========================================= */

function updateSummary(challenge) {
  const totals = getTodayTotals(challenge);

  const dateLabel = formatShortDate(totals.today);

  // 총 설정기간 목표금액
  document.getElementById("summaryTarget").textContent =
    formatMoney(challenge.targetAmount);

  // 날짜가 포함된 제목
  document.getElementById("summaryBudgetLabel").textContent =
    `${dateLabel} 누적예산`;

  document.getElementById("summarySpentLabel").textContent =
    `${dateLabel} 누적지출`;

  document.getElementById("summarySavedLabel").textContent =
    `${dateLabel} 누적 절약금액`;

  // 누적 예산
  document.getElementById("summaryBudget").textContent =
    formatMoney(totals.accumulatedBudget);

  // 누적 지출
  document.getElementById("summarySpent").textContent =
    formatMoney(totals.accumulatedSpent);

  // 누적 절약금액
  document.getElementById("summarySaved").textContent =
    formatMoney(totals.accumulatedSaved);

  // 목표 달성률
  const percent = challenge.targetAmount > 0
    ? Math.max(
        0,
        Math.min(
          100,
          Math.round(
            totals.accumulatedSaved /
            challenge.targetAmount * 100
          )
        )
      )
    : 0;

  document.getElementById("progressPercent").textContent =
    percent + "%";

  document.getElementById("progressBar").style.width =
    percent + "%";
}


/* =========================================
   지출 입력 및 저장
========================================= */

// 입력을 마치고 다른 곳으로 이동하면 저장
dailyRows.addEventListener("change", event => {
  const input = event.target.closest(
    ".daily-spend-input"
  );

  if (!input) return;

  const challenge = challenges.find(
    item => item.id === currentChallengeId
  );

  if (!challenge) return;

  const date = input.dataset.date;
  const amount = parseMoney(input.value);

  if (amount < 0) {
    alert("0원 이상의 금액을 입력해 주세요.");

    input.value = challenge.spends[date]
      ? formatNumber(challenge.spends[date])
      : "";

    return;
  }

  if (!challenge.spends) {
    challenge.spends = {};
  }

  // 숫자 형태로 저장
  challenge.spends[date] = amount;

  saveData();

  // 표와 요약 카드 갱신
  renderDailyTable(challenge);
  renderChallengeList();

  // 입력 중이던 날짜의 포커스 유지
  const newInput = dailyRows.querySelector(
    `[data-date="${date}"]`
  );

  if (newInput) {
    newInput.focus();
  }
});


/* =========================================
   목록으로 돌아가기
========================================= */

document.getElementById("backToListBtn").addEventListener(
  "click",
  () => {
    showView(homeView);
    renderChallengeList();
  }
);


/* =========================================
   도전 수정
========================================= */

document.getElementById("editChallengeBtn").addEventListener(
  "click",
  () => {
    const challenge = challenges.find(
      item => item.id === currentChallengeId
    );

    if (!challenge) return;

    challengeIdInput.value = challenge.id;
    challengeNameInput.value = challenge.name;

    startDateInput.value = challenge.startDate;
    endDateInput.value = challenge.endDate;

    targetAmountInput.value = formatNumber(
      challenge.targetAmount
    );

    dailyBudgetInput.value = formatNumber(
      challenge.dailyBudget
    );

    // 날짜를 변경해도 하루 예산을 유지
    // 목표 금액은 변경된 기간에 맞춰 자동 계산
    lastEditedBudgetField = "daily";

    document.getElementById("editorTitle").textContent =
      "소비 도전 수정";

    showView(editorView);
  }
);


/* =========================================
   도전 삭제
========================================= */

document.getElementById("deleteChallengeBtn").addEventListener(
  "click",
  () => {
    const confirmed = confirm(
      "이 소비 도전을 삭제할까요?\n삭제한 기록은 복구할 수 없습니다."
    );

    if (!confirmed) return;

    challenges = challenges.filter(
      item => item.id !== currentChallengeId
    );

    currentChallengeId = null;

    saveData();

    currentPage = 1;

    showView(homeView);
    renderChallengeList();
  }
);


/* =========================================
   날짜 변경 시 요약 갱신
========================================= */

function refreshCurrentSummary() {
  if (!currentChallengeId) return;

  const challenge = challenges.find(
    item => item.id === currentChallengeId
  );

  if (challenge) {
    updateSummary(challenge);
  }
}

function scheduleMidnightRefresh() {
  if (midnightTimer) {
    clearTimeout(midnightTimer);
  }

  const now = new Date();
  const nextMidnight = new Date(now);

  nextMidnight.setHours(24, 0, 1, 0);

  const delay = Math.max(
    1000,
    nextMidnight.getTime() - now.getTime()
  );

  midnightTimer = setTimeout(() => {
    refreshCurrentSummary();
    scheduleMidnightRefresh();
  }, delay);
}

// 앱을 다시 열거나 화면으로 돌아오면 날짜 갱신
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) {
    refreshCurrentSummary();
    scheduleMidnightRefresh();
  }
});


/* =========================================
   앱 시작
========================================= */

function initializeApp() {
  loadData();

  renderChallengeList();

  showView(homeView);

  scheduleMidnightRefresh();

  if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("./sw.js").catch(error => {
        console.error(
          "서비스 워커 등록 실패:",
          error
        );
      });
    });
  }
}

initializeApp();
