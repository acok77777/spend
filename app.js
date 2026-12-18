```javascript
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

  // 누적예산 대비 절약률 계산
  // 절약률 = 누적 절약금액 / 누적예산 * 100
  const percent = totals.accumulatedBudget > 0
    ? Math.round(
        totals.accumulatedSaved /
        totals.accumulatedBudget * 100
      )
    : 0;

  // 절약률 숫자는 실제 계산값을 표시하고,
  // 진행 막대 너비만 0~100% 범위로 제한
  document.getElementById("progressPercent").textContent =
    percent + "%";

  document.getElementById("progressBar").style.width =
    Math.max(0, Math.min(100, percent)) + "%";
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
