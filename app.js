
/* =========================================
   나의 소비 지출 표
   Main Application
========================================= */

const STORAGE_KEY = "my-spending-challenges-v1";
const PAGE_SIZE = 10;

let challenges = [];
let currentPage = 1;
let currentChallengeId = null;

// HTML 요소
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
   공통 함수
========================================= */

function formatMoney(value) {
  return Math.round(Number(value) || 0).toLocaleString("ko-KR") + "원";
}

function formatDate(dateString) {
  const date = new Date(dateString + "T00:00:00");

  const year = date.getFullYear();
  const month = date.getMonth() + 1;
  const day = date.getDate();

  return `${year}.${String(month).padStart(2, "0")}.${String(day).padStart(2, "0")}`;
}

function getDateCount(startDate, endDate) {
  const start = new Date(startDate + "T00:00:00");
  const end = new Date(endDate + "T00:00:00");

  return Math.floor(
    (Date.UTC(end.getFullYear(), end.getMonth(), end.getDate()) -
     Date.UTC(start.getFullYear(), start.getMonth(), start.getDate()))
    / 86400000
  ) + 1;
}

function createId() {
  return Date.now().toString() + Math.random().toString(36).slice(2, 8);
}


/* =========================================
   하루 예산 자동 계산
========================================= */

function updateDailyBudget() {
  const startDate = startDateInput.value;
  const endDate = endDateInput.value;
  const targetAmount = Number(targetAmountInput.value);

  if (
    !startDate ||
    !endDate ||
    endDate < startDate ||
    targetAmount <= 0
  ) {
    dailyBudgetInput.value = "";
    return;
  }

  const totalDays = getDateCount(startDate, endDate);

  dailyBudgetInput.value = Math.floor(
    targetAmount / totalDays
  );
}

startDateInput.addEventListener("change", updateDailyBudget);
endDateInput.addEventListener("change", updateDailyBudget);
targetAmountInput.addEventListener("input", updateDailyBudget);


/* =========================================
   데이터 저장 및 불러오기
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

  document.getElementById("editorTitle").textContent =
    "새로운 소비 도전";

  dailyBudgetInput.value = "";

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
  const targetAmount = Number(targetAmountInput.value);

  if (!name || !startDate || !endDate) {
    alert("모든 항목을 입력해 주세요.");
    return;
  }

  if (endDate < startDate) {
    alert("종료 날짜는 시작 날짜보다 빠를 수 없습니다.");
    return;
  }

  if (!Number.isFinite(targetAmount) || targetAmount <= 0) {
    alert("목표 금액을 1원 이상 입력해 주세요.");
    return;
  }

  const totalDays = getDateCount(startDate, endDate);

  if (totalDays <= 0) {
    alert("도전 기간을 확인해 주세요.");
    return;
  }

  // 목표 금액을 기간으로 나누어 하루 예산 자동 계산
  const dailyBudget = Math.floor(targetAmount / totalDays);

  dailyBudgetInput.value = dailyBudget;

  const existingChallenge = challenges.find(
    item => item.id === id
  );

  const challenge = {
    id: id || createId(),
    name,
    startDate,
    endDate,
    targetAmount,
    dailyBudget,
    spends: existingChallenge
      ? { ...(existingChallenge.spends || {}) }
      : {}
  };

  if (existingChallenge) {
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
    existingChallenge
      ? "도전 내용이 수정되었습니다."
      : "새 도전이 저장되었습니다."
  );
});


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
      </div>
    `;
    return;
  }

  const totalPages = Math.ceil(challenges.length / PAGE_SIZE);

  if (currentPage > totalPages) {
    currentPage = totalPages;
  }

  const startIndex = (currentPage - 1) * PAGE_SIZE;

  const pageItems = challenges.slice(
    startIndex,
    startIndex + PAGE_SIZE
  );

  pageItems.forEach(challenge => {
    const days = getDateCount(
      challenge.startDate,
      challenge.endDate
    );

    const totalBudget = days * challenge.dailyBudget;

    const totalSpent = Object.values(
      challenge.spends || {}
    ).reduce(
      (sum, value) => sum + (Number(value) || 0),
      0
    );

    const savedAmount = totalBudget - totalSpent;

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
    budget.textContent = "총 예산: " + formatMoney(totalBudget);

    const spent = document.createElement("p");
    spent.textContent = "총 지출: " + formatMoney(totalSpent);

    const saved = document.createElement("p");
    saved.textContent = "절약 금액: " + formatMoney(savedAmount);

    card.append(title, period, budget, spent, saved);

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
      page === currentPage ? "primary-btn" : "secondary-btn";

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
   도전 상세 화면 열기
========================================= */

challengeList.addEventListener("click", event => {
  const card = event.target.closest(".challenge-card");

  if (!card) return;

  openDetail(card.dataset.id);
});

challengeList.addEventListener("keydown", event => {
  if (event.key !== "Enter" && event.key !== " ") return;

  const card = event.target.closest(".challenge-card");

  if (!card) return;

  event.preventDefault();
  openDetail(card.dataset.id);
});


/* =========================================
   상세 화면 표시
========================================= */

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

    currentDate.setDate(currentDate.getDate() + i);

    const dateString = [
      currentDate.getFullYear(),
      String(currentDate.getMonth() + 1).padStart(2, "0"),
      String(currentDate.getDate()).padStart(2, "0")
    ].join("-");

    const dailySpent = Number(
      challenge.spends[dateString] || 0
    );

    accumulatedSpent += dailySpent;

    const accumulatedBudget =
      challenge.dailyBudget * (i + 1);

    const savedAmount =
      accumulatedBudget - accumulatedSpent;

    const row = document.createElement("tr");

    const dateCell = document.createElement("td");
    dateCell.textContent = formatDate(dateString);

    const budgetCell = document.createElement("td");
    budgetCell.textContent = formatMoney(accumulatedBudget);

    const spentCell = document.createElement("td");

    const spentInput = document.createElement("input");
    spentInput.type = "number";
    spentInput.min = "0";
    spentInput.step = "1";
    spentInput.placeholder = "0";
    spentInput.value = dailySpent;
    spentInput.dataset.date = dateString;
    spentInput.className = "daily-spend-input";
    spentInput.setAttribute(
      "aria-label",
      dateString + " 당일 지출"
    );

    spentCell.appendChild(spentInput);

    const totalSpentCell = document.createElement("td");
    totalSpentCell.textContent = formatMoney(accumulatedSpent);

    const savedCell = document.createElement("td");
    savedCell.textContent = formatMoney(savedAmount);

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
   당일 지출 입력 및 저장
========================================= */

dailyRows.addEventListener("change", event => {
  const input = event.target.closest(".daily-spend-input");

  if (!input) return;

  const challenge = challenges.find(
    item => item.id === currentChallengeId
  );

  if (!challenge) return;

  const date = input.dataset.date;
  const amount = Number(input.value);

  if (!Number.isFinite(amount) || amount < 0) {
    alert("0원 이상의 금액을 입력해 주세요.");
    input.value = challenge.spends[date] || 0;
    return;
  }

  if (!challenge.spends) {
    challenge.spends = {};
  }

  challenge.spends[date] = amount;

  saveData();

  renderDailyTable(challenge);

  const newInput = dailyRows.querySelector(
    `[data-date="${date}"]`
  );

  if (newInput) {
    newInput.focus();
  }

  renderChallengeList();
});


/* =========================================
   요약 금액 및 달성률
========================================= */

function updateSummary(challenge) {
  const totalDays = getDateCount(
    challenge.startDate,
    challenge.endDate
  );

  const totalBudget =
    totalDays * challenge.dailyBudget;

  const totalSpent = Object.values(
    challenge.spends || {}
  ).reduce(
    (sum, value) => sum + (Number(value) || 0),
    0
  );

  const savedAmount = totalBudget - totalSpent;

  document.getElementById("summaryTarget").textContent =
    formatMoney(challenge.targetAmount);

  document.getElementById("summaryBudget").textContent =
    formatMoney(totalBudget);

  document.getElementById("summarySpent").textContent =
    formatMoney(totalSpent);

  document.getElementById("summarySaved").textContent =
    formatMoney(savedAmount);

  const percent = challenge.targetAmount > 0
    ? Math.max(
        0,
        Math.min(
          100,
          Math.round(savedAmount / challenge.targetAmount * 100)
        )
      )
    : 0;

  document.getElementById("progressPercent").textContent =
    percent + "%";

  document.getElementById("progressBar").style.width =
    percent + "%";
}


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
    targetAmountInput.value = challenge.targetAmount;

    updateDailyBudget();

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
   앱 시작
========================================= */

function initializeApp() {
  loadData();
  renderChallengeList();

  showView(homeView);

  if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
      navigator.serviceWorker
        .register("./sw.js")
        .catch(error => {
          console.error("서비스 워커 등록 실패:", error);
        });
    });
  }
}

initializeApp();
