
const $ = (id) => document.getElementById(id);

const STORAGE_KEY = "my-spending-challenges-v1";

let challenges = load();
let currentId = null;
let editingId = null;
let page = 1;

const PAGE_SIZE = 10;

// 저장된 데이터 불러오기
function load() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
  } catch {
    return [];
  }
}

// 데이터 저장
function persist() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(challenges));
}

// 고유 ID 생성
function uid() {
  return Date.now().toString(36) +
    Math.random().toString(36).slice(2, 8);
}

// 금액 표시
function money(n) {
  return new Intl.NumberFormat("ko-KR")
    .format(Number(n) || 0) + "원";
}

// 날짜 표시
function dateText(s) {
  const d = new Date(s + "T00:00:00");

  return `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, "0")}.${String(d.getDate()).padStart(2, "0")}`;
}

// 시작일부터 종료일까지 날짜 수
function daysBetween(a, b) {
  const start = new Date(a + "T00:00:00");
  const end = new Date(b + "T00:00:00");

  return Math.floor((end - start) / 86400000) + 1;
}

// 날짜별 예산 및 지출 계산
function rowsFor(c) {

  const count = daysBetween(c.start, c.end);

  const rows = [];

  let cumulative = 0;

  for (let i = 0; i < count; i++) {

    const d = new Date(c.start + "T00:00:00");

    d.setDate(d.getDate() + i);

    const date =
      `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

    // 당일 지출
    const spent = Number(c.spends?.[date] || 0);

    // 지출 누적
    cumulative += spent;

    // 예산금 누적
    const budget = Number(c.dailyBudget || 0) * (i + 1);

    // 절약 금액
    const saved = budget - cumulative;

    rows.push({
      date,
      budget,
      spent,
      cumulative,
      saved
    });
  }

  return rows;
}

// 전체 합계 계산
function totals(c) {

  const rows = rowsFor(c);

  return {
    budget: rows.at(-1)?.budget || 0,
    spent: rows.at(-1)?.cumulative || 0,
    saved: (rows.at(-1)?.budget || 0) -
      (rows.at(-1)?.cumulative || 0)
  };
}

// 화면 전환
function show(view) {

  ["homeView", "editorView", "detailView"].forEach(id => {

    $(id).classList.toggle("hidden", id !== view);

  });

  window.scrollTo({
    top: 0,
    behavior: "smooth"
  });
}

// 알림 메시지
function toast(msg) {

  const t = $("toast");

  t.textContent = msg;

  t.classList.add("show");

  setTimeout(() => {
    t.classList.remove("show");
  }, 2200);
}

// HTML 특수문자 처리
function esc(s) {

  return String(s).replace(/[&<>"']/g, c => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[c]));

}

// 첫 화면 목록 표시
function renderHome() {

  challenges.sort((a, b) => b.updatedAt - a.updatedAt);

  $("totalCount").textContent =
    `${challenges.length}개의 도전`;

  const totalPages = Math.max(
    1,
    Math.ceil(challenges.length / PAGE_SIZE)
  );

  page = Math.min(page, totalPages);

  const visible = challenges.slice(
    (page - 1) * PAGE_SIZE,
    page * PAGE_SIZE
  );

  $("challengeList").innerHTML = visible.map(c => {

    const t = totals(c);

    const pct = c.goal > 0
      ? Math.max(0, Math.min(100,
          Math.round(t.saved / c.goal * 100)))
      : 0;

    return `
      <article class="challenge-card"
        data-id="${c.id}"
        tabindex="0"
        role="button">

        <h3>${esc(c.name)}</h3>

        <div class="dates">
          ${dateText(c.start)} ~ ${dateText(c.end)}
        </div>

        <div class="mini-stats">

          <div>
            <span>누적 지출</span>
            <b>${money(t.spent)}</b>
          </div>

          <div>
            <span>절약 금액</span>
            <b>${money(t.saved)}</b>
          </div>

        </div>

        <div class="mini-progress">
          <i style="width:${pct}%"></i>
        </div>

      </article>
    `;

  }).join("");

  $("emptyState").classList.toggle(
    "hidden",
    challenges.length > 0
  );

  $("pagination").innerHTML = totalPages > 1
    ? `
      <button ${page === 1 ? "disabled" : ""}
        data-page="${page - 1}">‹</button>

      ${Array.from({ length: totalPages }, (_, i) => `
        <button class="${page === i + 1 ? "active" : ""}"
          data-page="${i + 1}">
          ${i + 1}
        </button>
      `).join("")}

      <button ${page === totalPages ? "disabled" : ""}
        data-page="${page + 1}">›</button>
    `
    : "";
}

// 새 도전 만들기 및 수정 화면
function openEditor(id = null) {

  editingId = id;

  const c = id
    ? challenges.find(x => x.id === id)
    : null;

  $("editorTitle").textContent = c
    ? "도전 수정하기"
    : "새 도전 만들기";

  $("challengeName").value = c?.name || "";

  $("startDate").value = c?.start ||
    new Date().toISOString().slice(0, 10);

  $("endDate").value = c?.end ||
    new Date().toISOString().slice(0, 10);

  $("goalAmount").value = c?.goal ?? "";

  $("dailyBudget").value = c?.dailyBudget ?? "";

  show("editorView");
}

// 상세 화면 열기
function openDetail(id) {

  currentId = id;

  const c = challenges.find(x => x.id === id);

  if (!c) return;

  $("detailName").textContent = c.name;

  $("detailPeriod").textContent =
    `${dateText(c.start)} ~ ${dateText(c.end)} · ${daysBetween(c.start, c.end)}일`;

  renderDetail();

  show("detailView");
}

// 상세 화면 계산 및 표시
function renderDetail() {

  const c = challenges.find(x => x.id === currentId);

  if (!c) return;

  const rows = rowsFor(c);

  const t = totals(c);

  const pct = c.goal > 0
    ? Math.max(0, Math.min(100,
        Math.round(t.saved / c.goal * 100)))
    : 0;

  $("sumGoal").textContent = money(c.goal);

  $("sumBudget").textContent = money(t.budget);

  $("sumSpent").textContent = money(t.spent);

  $("sumSaved").textContent = money(t.saved);

  $("progressText").textContent = pct + "%";

  $("progressBar").style.width = pct + "%";

  $("progressCaption").textContent =
    `목표 ${money(c.goal)} 중 현재 절약 금액 ${money(t.saved)} · 남은 목표 ${money(Math.max(0, c.goal - t.saved))}`;

  // 날짜별 표 생성
  $("dailyRows").innerHTML = rows.map(r => `

    <tr>

      <td>${dateText(r.date)}</td>

      <td class="budget-cell">
        ${money(r.budget)}
      </td>

      <td>
        <input
          type="number"
          min="0"
          step="100"
          inputmode="numeric"
          aria-label="${dateText(r.date)} 당일 지출"
          data-date="${r.date}"
          value="${r.spent || ""}"
          placeholder="금액 입력">
      </td>

      <td>
        ${money(r.cumulative)}
      </td>

      <td class="${r.saved >= 0
        ? "saved-positive"
        : "saved-negative"}">

        ${money(r.saved)}

      </td>

    </tr>

  `).join("");

}

// 새 도전 버튼
$("createBtn").addEventListener("click", () => {
  openEditor();
});

// 처음 화면으로
$("homeBtn").addEventListener("click", () => {
  renderHome();
  show("homeView");
});

// 목록으로 이동
$("editorBack").addEventListener("click", () => {
  renderHome();
  show("homeView");
});

$("cancelEditor").addEventListener("click", () => {
  renderHome();
  show("homeView");
});

$("detailBack").addEventListener("click", () => {
  renderHome();
  show("homeView");
});

// 도전 저장
$("challengeForm").addEventListener("submit", e => {

  e.preventDefault();

  const name = $("challengeName").value.trim();

  const start = $("startDate").value;

  const end = $("endDate").value;

  const goal = Number($("goalAmount").value);

  const dailyBudget = Number($("dailyBudget").value);

  if (!name) {
    toast("도전 이름을 입력해 주세요.");
    return;
  }

  if (!start || !end || end < start) {
    toast("종료 날짜를 확인해 주세요.");
    return;
  }

  if (daysBetween(start, end) > 366) {
    toast("한 번의 도전은 최대 366일까지 설정할 수 있어요.");
    return;
  }

  if (goal < 0 || dailyBudget < 0) {
    toast("금액을 확인해 주세요.");
    return;
  }

  // 기존 도전 수정
  if (editingId) {

    const c = challenges.find(x => x.id === editingId);

    Object.assign(c, {
      name,
      start,
      end,
      goal,
      dailyBudget,
      updatedAt: Date.now()
    });

    c.spends = Object.fromEntries(
      Object.entries(c.spends || {})
        .filter(([d]) => d >= start && d <= end)
    );

    currentId = editingId;

    persist();

    toast("도전 내용을 수정했어요.");

    openDetail(currentId);

  } else {

    // 새 도전 생성
    const c = {
      id: uid(),
      name,
      start,
      end,
      goal,
      dailyBudget,
      spends: {},
      createdAt: Date.now(),
      updatedAt: Date.now()
    };

    challenges.push(c);

    persist();

    page = 1;

    toast("새 도전을 저장했어요.");

    renderHome();

    show("homeView");

  }

});

// 목록에서 도전 선택
$("challengeList").addEventListener("click", e => {

  const card = e.target.closest("[data-id]");

  if (card) {
    openDetail(card.dataset.id);
  }

});

// 키보드 선택 지원
$("challengeList").addEventListener("keydown", e => {

  if (
    (e.key === "Enter" || e.key === " ") &&
    e.target.matches("[data-id]")
  ) {

    e.preventDefault();

    openDetail(e.target.dataset.id);

  }

});

// 페이지 이동
$("pagination").addEventListener("click", e => {

  const b = e.target.closest("[data-page]");

  if (b) {

    page = Number(b.dataset.page);

    renderHome();

  }

});

// 당일 지출 입력
$("dailyRows").addEventListener("change", e => {

  if (!e.target.matches("input[data-date]")) return;

  const c = challenges.find(x => x.id === currentId);

  if (!c) return;

  const val = e.target.value.trim() === ""
    ? 0
    : Number(e.target.value);

  if (!Number.isFinite(val) || val < 0) {

    toast("0 이상의 금액을 입력해 주세요.");

    e.target.value = "";

    return;

  }

  c.spends = c.spends || {};

  const date = e.target.dataset.date;

  if (val === 0) {

    delete c.spends[date];

  } else {

    c.spends[date] = Math.floor(val);

  }

  c.updatedAt = Date.now();

  persist();

  renderDetail();

});

// 도전 수정
$("editBtn").addEventListener("click", () => {

  openEditor(currentId);

});

// 도전 삭제
$("deleteBtn").addEventListener("click", () => {

  const c = challenges.find(x => x.id === currentId);

  if (!c) return;

  if (confirm(
    `'${c.name}' 도전을 삭제할까요?\n삭제한 기록은 복구할 수 없습니다.`
  )) {

    challenges = challenges.filter(
      x => x.id !== currentId
    );

    persist();

    page = 1;

    renderHome();

    show("homeView");

    toast("도전을 삭제했어요.");

  }

});

// 더보기
$("moreBtn").addEventListener("click", () => {

  toast("수정과 삭제는 아래 버튼을 이용해 주세요.");

});

// PWA 서비스 워커 등록
if ("serviceWorker" in navigator && location.protocol !== "file:") {

  window.addEventListener("load", () => {

    navigator.serviceWorker.register("./sw.js")
      .catch(() => {});

  });

}

// 앱 시작
renderHome();
