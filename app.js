(() => {
  const STORAGE_KEY = "todo-app-items";
  const SHOPPING_KEY = "todo-app-shopping";
  const DIARY_KEY = "todo-app-diary";
  const RECIPE_KEY = "todo-app-recipes";
  const BOOK_KEY = "todo-app-books";

  // === DOM要素: TODO ===
  const form = document.getElementById("todo-form");
  const input = document.getElementById("todo-input");
  const alarmInput = document.getElementById("todo-alarm-time");
  const list = document.getElementById("todo-list");
  const countEl = document.getElementById("count");
  const footer = document.getElementById("footer");
  const clearBtn = document.getElementById("clear-completed");
  const filterBtns = document.querySelectorAll(".filter-btn");
  const calDays = document.getElementById("cal-days");
  const calTitle = document.getElementById("cal-title");
  const prevMonthBtn = document.getElementById("prev-month");
  const nextMonthBtn = document.getElementById("next-month");
  const selectedDateLabel = document.getElementById("selected-date-label");
  const notificationBanner = document.getElementById("notification-banner");

  // === DOM要素: 買い物リスト ===
  const shoppingForm = document.getElementById("shopping-form");
  const shoppingInput = document.getElementById("shopping-input");
  const shoppingQty = document.getElementById("shopping-qty");
  const shoppingList = document.getElementById("shopping-list");
  const shoppingCountEl = document.getElementById("shopping-count");
  const shoppingFooter = document.getElementById("shopping-footer");
  const shoppingClearBtn = document.getElementById("shopping-clear");

  // === DOM要素: つぶやき ===
  const diaryText = document.getElementById("diary-text");
  const diarySaveBtn = document.getElementById("diary-save-btn");
  const diaryHistory = document.getElementById("diary-history");
  const moodBtns = document.querySelectorAll(".mood-btn");

  // === DOM要素: 読みたい本 ===
  const bookForm = document.getElementById("book-form");
  const bookTitleInput = document.getElementById("book-title");
  const bookMemoInput = document.getElementById("book-memo");
  const bookListEl = document.getElementById("book-list");
  const bookFilterBtns = document.querySelectorAll("[data-book-filter]");
  const bookCountEl = document.getElementById("book-count");
  const bookFooter = document.getElementById("book-footer");

  // === DOM要素: 買い物モチベーション ===
  const starBtns = document.querySelectorAll(".star-btn");

  // === DOM要素: タブ ===
  const modeTabs = document.querySelectorAll(".mode-tab");
  const todoMode = document.getElementById("todo-mode");
  const shoppingMode = document.getElementById("shopping-mode");
  const diaryMode = document.getElementById("diary-mode");
  const recipeMode = document.getElementById("recipe-mode");
  const bookMode = document.getElementById("book-mode");

  let todos = [];
  let shoppingItems = [];
  let diaryEntries = [];
  let recipes = [];
  let books = [];
  let selectedMotivation = 0;
  let bookFilter = "all";
  let currentFilter = "all";
  let selectedMood = null;
  let idCounter = 0;
  let lastCheckedDate = formatDate(new Date());

  // カレンダー状態
  function getToday() { return new Date(); }
  let calYear = getToday().getFullYear();
  let calMonth = getToday().getMonth();
  let selectedDate = formatDate(getToday());


  const MOOD_LABELS = {
    great: "\u{1f606}",
    good: "\u{1f60a}",
    normal: "\u{1f610}",
    bad: "\u{1f622}",
    angry: "\u{1f620}",
  };

  // #6: 安全なID生成
  function generateId() {
    return Date.now().toString(36) + (idCounter++).toString(36);
  }

  // #2: 削除確認ダイアログ
  function confirmAction(message) {
    return new Promise((resolve) => {
      const overlay = document.createElement("div");
      overlay.className = "confirm-overlay";

      const dialog = document.createElement("div");
      dialog.className = "confirm-dialog";

      const p = document.createElement("p");
      p.textContent = message;

      const actions = document.createElement("div");
      actions.className = "confirm-actions";

      const cancelBtn = document.createElement("button");
      cancelBtn.className = "confirm-cancel";
      cancelBtn.textContent = "キャンセル";

      const okBtn = document.createElement("button");
      okBtn.className = "confirm-ok";
      okBtn.textContent = "削除";

      cancelBtn.addEventListener("click", () => { overlay.remove(); resolve(false); });
      okBtn.addEventListener("click", () => { overlay.remove(); resolve(true); });
      overlay.addEventListener("click", (e) => { if (e.target === overlay) { overlay.remove(); resolve(false); } });

      actions.append(cancelBtn, okBtn);
      dialog.append(p, actions);
      overlay.appendChild(dialog);
      document.body.appendChild(overlay);
    });
  }

  // =====================
  //  タブ切り替え
  // =====================
  modeTabs.forEach((tab) => {
    tab.addEventListener("click", () => {
      modeTabs.forEach((t) => t.classList.remove("active"));
      tab.classList.add("active");
      todoMode.classList.add("hidden");
      shoppingMode.classList.add("hidden");
      diaryMode.classList.add("hidden");
      recipeMode.classList.add("hidden");
      bookMode.classList.add("hidden");
      if (tab.dataset.mode === "todo") todoMode.classList.remove("hidden");
      else if (tab.dataset.mode === "shopping") shoppingMode.classList.remove("hidden");
      else if (tab.dataset.mode === "diary") {
        diaryMode.classList.remove("hidden");
        renderTimeline();
      } else if (tab.dataset.mode === "recipe") {
        recipeMode.classList.remove("hidden");
        renderRecipes();
      } else if (tab.dataset.mode === "book") {
        bookMode.classList.remove("hidden");
        renderBooks();
      }
    });
  });

  // =====================
  //  共通ユーティリティ
  // =====================
  function formatDate(d) {
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, "0");
    const day = String(d.getDate()).padStart(2, "0");
    return `${y}-${m}-${day}`;
  }

  function formatDateLabel(dateStr) {
    const [y, m, d] = dateStr.split("-");
    const weekdays = ["\u65e5", "\u6708", "\u706b", "\u6c34", "\u6728", "\u91d1", "\u571f"];
    const date = new Date(Number(y), Number(m) - 1, Number(d));
    return `${Number(y)}\u5e74${Number(m)}\u6708${Number(d)}\u65e5 (${weekdays[date.getDay()]})`;
  }

  function buildCalendarDays(container, year, month, selDate, markedDates, extraMarked, onSelect, overdueDates) {
    const firstDay = new Date(year, month, 1).getDay();
    const lastDate = new Date(year, month + 1, 0).getDate();
    const prevLastDate = new Date(year, month, 0).getDate();
    const todayStr = formatDate(getToday());

    container.innerHTML = "";

    function makeBtn(day, dateStr, isOther, dayOfWeek) {
      const btn = document.createElement("button");
      btn.className = "cal-day";
      btn.textContent = day;
      btn.setAttribute("aria-label", formatDateLabel(dateStr));
      if (isOther) btn.classList.add("other-month");
      if (dateStr === todayStr) btn.classList.add("today");
      if (dateStr === selDate) btn.classList.add("selected");
      if (markedDates && markedDates.has(dateStr)) btn.classList.add("has-todo");
      if (extraMarked && extraMarked.has(dateStr)) btn.classList.add("has-diary");
      if (overdueDates && overdueDates.has(dateStr)) btn.classList.add("has-overdue");
      if (dayOfWeek === 0) btn.classList.add("sunday");
      if (dayOfWeek === 6) btn.classList.add("saturday");
      btn.addEventListener("click", () => onSelect(dateStr, isOther));
      return btn;
    }

    for (let i = firstDay - 1; i >= 0; i--) {
      const day = prevLastDate - i;
      const d = new Date(year, month - 1, day);
      container.appendChild(makeBtn(day, formatDate(d), true, d.getDay()));
    }
    for (let day = 1; day <= lastDate; day++) {
      const d = new Date(year, month, day);
      container.appendChild(makeBtn(day, formatDate(d), false, d.getDay()));
    }
    const rem = (7 - (container.children.length % 7)) % 7;
    for (let day = 1; day <= rem; day++) {
      const d = new Date(year, month + 1, day);
      container.appendChild(makeBtn(day, formatDate(d), true, d.getDay()));
    }
  }

  // =====================
  //  TODO機能
  // =====================
  function loadTodos() {
    try {
      const data = localStorage.getItem(STORAGE_KEY);
      todos = data ? JSON.parse(data) : [];
      todos.forEach((t) => {
        if (!t.date) t.date = selectedDate;
        if (t.alarm === undefined) t.alarm = null;
        if (t.alarmFired === undefined) t.alarmFired = false;
      });
    } catch (e) { console.error("loadTodos failed:", e); todos = []; }
  }

  function saveTodos() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(todos));
    } catch (e) {
      console.error("saveTodos failed:", e);
      alert("データの保存に失敗しました。ストレージの空き容量を確認してください。");
    }
  }

  function datesWithTodos() {
    const dates = new Set();
    todos.forEach((t) => dates.add(t.date));
    return dates;
  }

  function datesWithOverdue() {
    const todayStr = formatDate(getToday());
    const dates = new Set();
    todos.forEach((t) => { if (!t.completed && t.date < todayStr) dates.add(t.date); });
    return dates;
  }

  function renderCalendar() {
    calTitle.textContent = `${calYear}\u5e74${calMonth + 1}\u6708`;
    buildCalendarDays(calDays, calYear, calMonth, selectedDate, datesWithTodos(), null, (dateStr, isOther) => {
      selectedDate = dateStr;
      if (isOther) {
        const d = new Date(dateStr);
        calYear = d.getFullYear();
        calMonth = d.getMonth();
      }
      renderCalendar();
      renderTodos();
    }, datesWithOverdue());
    selectedDateLabel.textContent = formatDateLabel(selectedDate);
  }

  function addTodo(text, alarmTime) {
    todos.push({
      id: generateId(),
      text: text.trim(),
      completed: false,
      date: selectedDate,
      alarm: alarmTime || null,
      alarmFired: false,
    });
    saveTodos();
    renderCalendar();
    renderTodos();
  }

  function toggleTodo(id) {
    const todo = todos.find((t) => t.id === id);
    if (todo) { todo.completed = !todo.completed; saveTodos(); renderTodos(); }
  }

  async function deleteTodo(id) {
    const ok = await confirmAction("\u3053\u306e\u30bf\u30b9\u30af\u3092\u524a\u9664\u3057\u307e\u3059\u304b\uff1f");
    if (!ok) return;
    todos = todos.filter((t) => t.id !== id);
    saveTodos();
    renderCalendar();
    renderTodos();
  }

  async function clearCompletedTodos() {
    const count = todos.filter((t) => t.date === selectedDate && t.completed).length;
    if (count === 0) return;
    const ok = await confirmAction(`\u5b8c\u4e86\u6e08\u307f${count}\u4ef6\u3092\u524a\u9664\u3057\u307e\u3059\u304b\uff1f`);
    if (!ok) return;
    todos = todos.filter((t) => !(t.date === selectedDate && t.completed));
    saveTodos();
    renderCalendar();
    renderTodos();
  }

  function setAlarm(id, time) {
    const todo = todos.find((t) => t.id === id);
    if (todo) {
      todo.alarm = time;
      todo.alarmFired = false;
      saveTodos();
      renderTodos();
    }
  }

  function clearAlarm(id) {
    const todo = todos.find((t) => t.id === id);
    if (todo) {
      todo.alarm = null;
      todo.alarmFired = false;
      saveTodos();
      renderTodos();
    }
  }

  function getFilteredTodos() {
    const dayTodos = todos.filter((t) => t.date === selectedDate);
    switch (currentFilter) {
      case "active": return dayTodos.filter((t) => !t.completed);
      case "completed": return dayTodos.filter((t) => t.completed);
      default: return dayTodos;
    }
  }

  // #7: アクセシビリティ対応のチェックボックス生成
  function createCheckbox(checked, onClick) {
    const checkbox = document.createElement("div");
    checkbox.className = "todo-checkbox";
    checkbox.setAttribute("role", "checkbox");
    checkbox.setAttribute("aria-checked", String(checked));
    checkbox.setAttribute("tabindex", "0");
    checkbox.addEventListener("click", onClick);
    checkbox.addEventListener("keydown", (e) => {
      if (e.key === " " || e.key === "Enter") { e.preventDefault(); onClick(); }
    });
    return checkbox;
  }

  function renderTodos() {
    const filtered = getFilteredTodos();
    const dayTodos = todos.filter((t) => t.date === selectedDate);
    list.innerHTML = "";

    if (filtered.length === 0) {
      const empty = document.createElement("li");
      empty.className = "empty-message";
      empty.textContent =
        currentFilter === "all" ? "\u30bf\u30b9\u30af\u306f\u3042\u308a\u307e\u305b\u3093"
        : currentFilter === "active" ? "\u672a\u5b8c\u4e86\u306e\u30bf\u30b9\u30af\u306f\u3042\u308a\u307e\u305b\u3093"
        : "\u5b8c\u4e86\u3057\u305f\u30bf\u30b9\u30af\u306f\u3042\u308a\u307e\u305b\u3093";
      list.appendChild(empty);
    } else {
      const todayStr = formatDate(getToday());
      filtered.forEach((todo) => {
        const li = document.createElement("li");
        const isOverdue = !todo.completed && todo.date < todayStr;
        li.className = "todo-item" + (todo.completed ? " completed" : "") + (isOverdue ? " overdue" : "");

        const checkbox = createCheckbox(todo.completed, () => toggleTodo(todo.id));

        const text = document.createElement("span");
        text.className = "todo-text";
        text.textContent = todo.text;

        const deleteBtn = document.createElement("button");
        deleteBtn.className = "delete-btn";
        deleteBtn.textContent = "\u00d7";
        deleteBtn.setAttribute("aria-label", "\u524a\u9664");
        deleteBtn.addEventListener("click", () => deleteTodo(todo.id));

        li.append(checkbox, text);
        if (todo.alarm) {
          const alarmBadge = document.createElement("span");
          alarmBadge.className = "alarm-badge" + (todo.alarmFired ? " alarm-fired" : "");
          alarmBadge.textContent = todo.alarm;
          li.appendChild(alarmBadge);
        }
        li.appendChild(deleteBtn);
        list.appendChild(li);
      });
    }

    const activeCount = dayTodos.filter((t) => !t.completed).length;
    countEl.textContent = `${activeCount} \u4ef6\u306e\u672a\u5b8c\u4e86\u30bf\u30b9\u30af`;
    footer.className = dayTodos.length === 0 ? "footer hidden" : "footer";
  }

  // TODOイベント
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const text = input.value.trim();
    const alarmTime = alarmInput ? alarmInput.value : "";
    if (text) {
      addTodo(text, alarmTime);
      input.value = "";
      if (alarmInput) alarmInput.value = "";
      input.focus();
    }
  });

  filterBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      filterBtns.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      currentFilter = btn.dataset.filter;
      renderTodos();
    });
  });

  clearBtn.addEventListener("click", clearCompletedTodos);

  prevMonthBtn.addEventListener("click", () => {
    calMonth--;
    if (calMonth < 0) { calMonth = 11; calYear--; }
    renderCalendar();
  });

  nextMonthBtn.addEventListener("click", () => {
    calMonth++;
    if (calMonth > 11) { calMonth = 0; calYear++; }
    renderCalendar();
  });

  // =====================
  //  買い物リスト機能
  // =====================
  function loadShopping() {
    try {
      const data = localStorage.getItem(SHOPPING_KEY);
      shoppingItems = data ? JSON.parse(data) : [];
      shoppingItems.forEach((s) => {
        if (s.motivation === undefined) s.motivation = 0;
      });
    } catch (e) { console.error("loadShopping failed:", e); shoppingItems = []; }
  }

  function saveShopping() {
    try {
      localStorage.setItem(SHOPPING_KEY, JSON.stringify(shoppingItems));
    } catch (e) {
      console.error("saveShopping failed:", e);
      alert("データの保存に失敗しました。ストレージの空き容量を確認してください。");
    }
  }

  function addShoppingItem(text, qty, motivation) {
    shoppingItems.push({ id: generateId(), text: text.trim(), qty: qty, motivation: motivation || 0, completed: false });
    saveShopping();
    renderShopping();
  }

  function toggleShoppingItem(id) {
    const item = shoppingItems.find((s) => s.id === id);
    if (item) { item.completed = !item.completed; saveShopping(); renderShopping(); }
  }

  async function deleteShoppingItem(id) {
    const ok = await confirmAction("\u3053\u306e\u30a2\u30a4\u30c6\u30e0\u3092\u524a\u9664\u3057\u307e\u3059\u304b\uff1f");
    if (!ok) return;
    shoppingItems = shoppingItems.filter((s) => s.id !== id);
    saveShopping();
    renderShopping();
  }

  async function clearCompletedShopping() {
    const count = shoppingItems.filter((s) => s.completed).length;
    if (count === 0) return;
    const ok = await confirmAction(`\u8cfc\u5165\u6e08\u307f${count}\u4ef6\u3092\u524a\u9664\u3057\u307e\u3059\u304b\uff1f`);
    if (!ok) return;
    shoppingItems = shoppingItems.filter((s) => !s.completed);
    saveShopping();
    renderShopping();
  }

  function renderShopping() {
    shoppingList.innerHTML = "";

    if (shoppingItems.length === 0) {
      const empty = document.createElement("li");
      empty.className = "empty-message";
      empty.textContent = "\u8cb7\u3044\u7269\u30ea\u30b9\u30c8\u306f\u7a7a\u3067\u3059";
      shoppingList.appendChild(empty);
    } else {
      const sorted = [...shoppingItems].sort((a, b) => {
        if (a.completed !== b.completed) return a.completed - b.completed;
        return (b.motivation || 0) - (a.motivation || 0);
      });
      sorted.forEach((item) => {
        const li = document.createElement("li");
        li.className = "todo-item" + (item.completed ? " completed" : "");

        const checkbox = createCheckbox(item.completed, () => toggleShoppingItem(item.id));

        const text = document.createElement("span");
        text.className = "todo-text";
        text.textContent = item.text;

        li.append(checkbox, text);

        // モチベーション（星）表示
        if (item.motivation && item.motivation > 0) {
          const motivBadge = document.createElement("span");
          motivBadge.className = "motivation-badge";
          motivBadge.textContent = "\u2605".repeat(item.motivation);
          li.appendChild(motivBadge);
        }

        // #5: 数量1なら非表示
        if (item.qty > 1) {
          const qtyBadge = document.createElement("span");
          qtyBadge.className = "shopping-qty-badge";
          qtyBadge.textContent = `x${item.qty}`;
          li.appendChild(qtyBadge);
        }

        const deleteBtn = document.createElement("button");
        deleteBtn.className = "delete-btn";
        deleteBtn.textContent = "\u00d7";
        deleteBtn.setAttribute("aria-label", "\u524a\u9664");
        deleteBtn.addEventListener("click", () => deleteShoppingItem(item.id));
        li.appendChild(deleteBtn);

        shoppingList.appendChild(li);
      });
    }

    const remaining = shoppingItems.filter((s) => !s.completed).length;
    shoppingCountEl.textContent = `${remaining} \u4ef6\u306e\u672a\u8cfc\u5165`;
    shoppingFooter.className = shoppingItems.length === 0 ? "footer hidden" : "footer";
  }

  // 買い物モチベーション星の選択
  function updateStarBtns() {
    starBtns.forEach((btn) => {
      const star = parseInt(btn.dataset.star);
      btn.classList.toggle("selected", star <= selectedMotivation);
    });
  }

  starBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      const star = parseInt(btn.dataset.star);
      selectedMotivation = selectedMotivation === star ? 0 : star;
      updateStarBtns();
    });
  });

  shoppingForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const text = shoppingInput.value.trim();
    const qty = Math.max(1, parseInt(shoppingQty.value) || 1);
    if (text) {
      addShoppingItem(text, qty, selectedMotivation);
      shoppingInput.value = "";
      shoppingQty.value = "1";
      selectedMotivation = 0;
      updateStarBtns();
      shoppingInput.focus();
    }
  });

  shoppingClearBtn.addEventListener("click", clearCompletedShopping);

  // =====================
  //  つぶやき機能
  // =====================
  function loadDiary() {
    try {
      const data = localStorage.getItem(DIARY_KEY);
      diaryEntries = data ? JSON.parse(data) : [];
      // 後方互換性: 旧形式(date only)→新形式(id + timestamp)
      diaryEntries.forEach((e) => {
        if (!e.id) e.id = generateId();
        if (!e.timestamp) e.timestamp = e.date ? e.date + "T00:00:00.000Z" : new Date().toISOString();
      });
    } catch (e) { console.error("loadDiary failed:", e); diaryEntries = []; }
  }

  function saveDiary() {
    try {
      localStorage.setItem(DIARY_KEY, JSON.stringify(diaryEntries));
    } catch (e) {
      console.error("saveDiary failed:", e);
      alert("\u30c7\u30fc\u30bf\u306e\u4fdd\u5b58\u306b\u5931\u6557\u3057\u307e\u3057\u305f\u3002\u30b9\u30c8\u30ec\u30fc\u30b8\u306e\u7a7a\u304d\u5bb9\u91cf\u3092\u78ba\u8a8d\u3057\u3066\u304f\u3060\u3055\u3044\u3002");
    }
  }

  function updateMoodBtns() {
    moodBtns.forEach((btn) => {
      btn.classList.toggle("selected", btn.dataset.mood === selectedMood);
    });
  }

  function postTweet() {
    const text = diaryText.value.trim();
    if (!text) return;

    diaryEntries.push({
      id: generateId(),
      text,
      mood: selectedMood,
      timestamp: new Date().toISOString(),
    });

    saveDiary();
    diaryText.value = "";
    selectedMood = null;
    updateMoodBtns();
    renderTimeline();

    diarySaveBtn.textContent = "\u6295\u7a3f\u3057\u307e\u3057\u305f";
    diarySaveBtn.classList.add("saved");
    setTimeout(() => {
      diarySaveBtn.textContent = "\u6295\u7a3f";
      diarySaveBtn.classList.remove("saved");
    }, 1500);
  }

  async function deleteTweet(id) {
    const ok = await confirmAction("\u3053\u306e\u3064\u3076\u3084\u304d\u3092\u524a\u9664\u3057\u307e\u3059\u304b\uff1f");
    if (!ok) return;
    diaryEntries = diaryEntries.filter((e) => e.id !== id);
    saveDiary();
    renderTimeline();
  }

  function formatTimestamp(isoStr) {
    const d = new Date(isoStr);
    const now = new Date();
    const diffMs = now - d;
    const diffMin = Math.floor(diffMs / 60000);
    const diffHour = Math.floor(diffMs / 3600000);

    if (diffMin < 1) return "\u305f\u3063\u305f\u4eca";
    if (diffMin < 60) return `${diffMin}\u5206\u524d`;
    if (diffHour < 24) return `${diffHour}\u6642\u9593\u524d`;

    const m = d.getMonth() + 1;
    const day = d.getDate();
    const h = String(d.getHours()).padStart(2, "0");
    const min = String(d.getMinutes()).padStart(2, "0");

    if (d.getFullYear() === now.getFullYear()) {
      return `${m}\u6708${day}\u65e5 ${h}:${min}`;
    }
    return `${d.getFullYear()}\u5e74${m}\u6708${day}\u65e5 ${h}:${min}`;
  }

  function renderTimeline() {
    diaryHistory.innerHTML = "";

    const sorted = [...diaryEntries].sort((a, b) => b.timestamp.localeCompare(a.timestamp));

    if (sorted.length === 0) {
      const empty = document.createElement("div");
      empty.className = "tweet-empty";
      empty.textContent = "\u307e\u3060\u3064\u3076\u3084\u304d\u304c\u3042\u308a\u307e\u305b\u3093";
      diaryHistory.appendChild(empty);
      return;
    }

    sorted.forEach((entry) => {
      const card = document.createElement("div");
      card.className = "tweet-card";

      const header = document.createElement("div");
      header.className = "tweet-card-header";

      if (entry.mood) {
        const moodEl = document.createElement("span");
        moodEl.className = "tweet-card-mood";
        moodEl.textContent = MOOD_LABELS[entry.mood] || "";
        header.appendChild(moodEl);
      }

      const timeEl = document.createElement("span");
      timeEl.className = "tweet-card-time";
      timeEl.textContent = formatTimestamp(entry.timestamp);
      header.appendChild(timeEl);

      const textEl = document.createElement("div");
      textEl.className = "tweet-card-text";
      textEl.textContent = entry.text;

      const footer = document.createElement("div");
      footer.className = "tweet-card-footer";

      const delBtn = document.createElement("button");
      delBtn.className = "tweet-card-delete";
      delBtn.textContent = "\u524a\u9664";
      delBtn.addEventListener("click", () => deleteTweet(entry.id));
      footer.appendChild(delBtn);

      card.append(header, textEl, footer);
      diaryHistory.appendChild(card);
    });
  }

  // つぶやきイベント
  moodBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      selectedMood = selectedMood === btn.dataset.mood ? null : btn.dataset.mood;
      updateMoodBtns();
    });
  });

  diarySaveBtn.addEventListener("click", postTweet);

  // Ctrl+Enter / Cmd+Enter で投稿
  diaryText.addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
      e.preventDefault();
      postTweet();
    }
  });

  // =====================
  //  レシピ機能
  // =====================
  const recipeForm = document.getElementById("recipe-form");
  const recipeNameInput = document.getElementById("recipe-name");
  const recipeUrlInput = document.getElementById("recipe-url");
  const recipeListEl = document.getElementById("recipe-list");

  function loadRecipes() {
    try {
      const data = localStorage.getItem(RECIPE_KEY);
      recipes = data ? JSON.parse(data) : [];
    } catch (e) { console.error("loadRecipes failed:", e); recipes = []; }
  }

  function saveRecipes() {
    try {
      localStorage.setItem(RECIPE_KEY, JSON.stringify(recipes));
    } catch (e) {
      console.error("saveRecipes failed:", e);
      alert("\u30c7\u30fc\u30bf\u306e\u4fdd\u5b58\u306b\u5931\u6557\u3057\u307e\u3057\u305f\u3002");
    }
  }

  function extractYouTubeId(url) {
    if (!url) return null;
    const patterns = [
      /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/|youtube\.com\/shorts\/)([a-zA-Z0-9_-]{11})/,
    ];
    for (const p of patterns) {
      const m = url.match(p);
      if (m) return m[1];
    }
    return null;
  }

  function isSafeUrl(url) {
    if (!url) return true;
    try {
      const u = new URL(url);
      return u.protocol === "http:" || u.protocol === "https:";
    } catch { return false; }
  }

  function addRecipe(name, url) {
    const safeUrl = isSafeUrl(url) ? url.trim() : "";
    recipes.push({
      id: generateId(),
      name: name.trim(),
      url: safeUrl,
      createdAt: new Date().toISOString(),
    });
    saveRecipes();
    renderRecipes();
  }

  async function deleteRecipe(id) {
    const ok = await confirmAction("\u3053\u306e\u30ec\u30b7\u30d4\u3092\u524a\u9664\u3057\u307e\u3059\u304b\uff1f");
    if (!ok) return;
    recipes = recipes.filter((r) => r.id !== id);
    saveRecipes();
    renderRecipes();
  }

  function renderRecipes() {
    recipeListEl.innerHTML = "";

    if (recipes.length === 0) {
      const empty = document.createElement("div");
      empty.className = "recipe-empty";
      empty.textContent = "\u30ec\u30b7\u30d4\u304c\u307e\u3060\u3042\u308a\u307e\u305b\u3093";
      recipeListEl.appendChild(empty);
      return;
    }

    const sorted = [...recipes].sort((a, b) => b.createdAt.localeCompare(a.createdAt));

    sorted.forEach((recipe) => {
      const card = document.createElement("div");
      card.className = "recipe-card";

      // サムネイル
      const thumb = document.createElement("div");
      thumb.className = "recipe-thumb";
      const videoId = extractYouTubeId(recipe.url);
      if (videoId) {
        const img = document.createElement("img");
        img.src = `https://img.youtube.com/vi/${videoId}/mqdefault.jpg`;
        img.alt = recipe.name;
        img.loading = "lazy";
        thumb.appendChild(img);
        if (isSafeUrl(recipe.url)) thumb.addEventListener("click", () => window.open(recipe.url, "_blank"));
      } else {
        const placeholder = document.createElement("div");
        placeholder.className = "recipe-thumb-placeholder";
        placeholder.textContent = "\u{1f373}";
        thumb.appendChild(placeholder);
        if (recipe.url && isSafeUrl(recipe.url)) thumb.addEventListener("click", () => window.open(recipe.url, "_blank"));
      }

      // 情報
      const info = document.createElement("div");
      info.className = "recipe-info";

      const nameEl = document.createElement("div");
      nameEl.className = "recipe-name";
      nameEl.textContent = recipe.name;
      info.appendChild(nameEl);

      if (recipe.url && isSafeUrl(recipe.url)) {
        const linkEl = document.createElement("a");
        linkEl.className = "recipe-url-link";
        linkEl.href = recipe.url;
        linkEl.target = "_blank";
        linkEl.rel = "noopener noreferrer";
        linkEl.textContent = videoId ? "YouTube \u3067\u898b\u308b \u25b6" : recipe.url;
        info.appendChild(linkEl);
      }

      // 削除ボタン
      const actions = document.createElement("div");
      actions.className = "recipe-card-actions";

      const delBtn = document.createElement("button");
      delBtn.className = "recipe-delete-btn";
      delBtn.textContent = "\u00d7";
      delBtn.setAttribute("aria-label", "\u524a\u9664");
      delBtn.addEventListener("click", () => deleteRecipe(recipe.id));
      actions.appendChild(delBtn);

      card.append(thumb, info, actions);
      recipeListEl.appendChild(card);
    });
  }

  recipeForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const name = recipeNameInput.value.trim();
    const url = recipeUrlInput.value.trim();
    if (name) {
      addRecipe(name, url);
      recipeNameInput.value = "";
      recipeUrlInput.value = "";
      recipeNameInput.focus();
    }
  });

  // =====================
  //  読みたい本機能
  // =====================
  function loadBooks() {
    try {
      const data = localStorage.getItem(BOOK_KEY);
      books = data ? JSON.parse(data) : [];
    } catch (e) { console.error("loadBooks failed:", e); books = []; }
  }

  function saveBooks() {
    try {
      localStorage.setItem(BOOK_KEY, JSON.stringify(books));
    } catch (e) {
      console.error("saveBooks failed:", e);
      alert("\u30c7\u30fc\u30bf\u306e\u4fdd\u5b58\u306b\u5931\u6557\u3057\u307e\u3057\u305f\u3002");
    }
  }

  function addBook(title, memo) {
    books.push({
      id: generateId(),
      title: title.trim(),
      memo: memo.trim(),
      read: false,
      createdAt: new Date().toISOString(),
    });
    saveBooks();
    renderBooks();
  }

  function toggleBookRead(id) {
    const book = books.find((b) => b.id === id);
    if (book) { book.read = !book.read; saveBooks(); renderBooks(); }
  }

  function startEditBook(id, card) {
    const book = books.find((b) => b.id === id);
    if (!book) return;

    // 既に編集中なら何もしない
    if (card.classList.contains("book-editing")) return;
    card.classList.add("book-editing");

    const info = card.querySelector(".book-info");
    info.innerHTML = "";

    const titleInput = document.createElement("input");
    titleInput.type = "text";
    titleInput.className = "book-edit-input";
    titleInput.value = book.title;

    const memoInput = document.createElement("textarea");
    memoInput.className = "book-edit-input book-edit-textarea";
    memoInput.value = book.memo || "";
    memoInput.rows = 2;

    const btnRow = document.createElement("div");
    btnRow.className = "book-edit-actions";

    const saveBtn = document.createElement("button");
    saveBtn.className = "book-edit-save";
    saveBtn.textContent = "\u4fdd\u5b58";

    const cancelBtn = document.createElement("button");
    cancelBtn.className = "book-edit-cancel";
    cancelBtn.textContent = "\u30ad\u30e3\u30f3\u30bb\u30eb";

    function doSave() {
      const newTitle = titleInput.value.trim();
      if (!newTitle) return;
      book.title = newTitle;
      book.memo = memoInput.value.trim();
      saveBooks();
      renderBooks();
    }

    function doCancel() {
      renderBooks();
    }

    saveBtn.addEventListener("click", (e) => { e.stopPropagation(); doSave(); });
    cancelBtn.addEventListener("click", (e) => { e.stopPropagation(); doCancel(); });

    btnRow.append(cancelBtn, saveBtn);
    info.append(titleInput, memoInput, btnRow);
    titleInput.focus();
  }

  async function deleteBook(id) {
    const ok = await confirmAction("\u3053\u306e\u672c\u3092\u524a\u9664\u3057\u307e\u3059\u304b\uff1f");
    if (!ok) return;
    books = books.filter((b) => b.id !== id);
    saveBooks();
    renderBooks();
  }

  function getFilteredBooks() {
    switch (bookFilter) {
      case "unread": return books.filter((b) => !b.read);
      case "read": return books.filter((b) => b.read);
      default: return books;
    }
  }

  function renderBooks() {
    bookListEl.innerHTML = "";
    const filtered = getFilteredBooks();

    if (filtered.length === 0) {
      const empty = document.createElement("div");
      empty.className = "book-empty";
      empty.textContent =
        bookFilter === "all" ? "\u8aad\u307f\u305f\u3044\u672c\u304c\u307e\u3060\u3042\u308a\u307e\u305b\u3093"
        : bookFilter === "unread" ? "\u672a\u8aad\u306e\u672c\u306f\u3042\u308a\u307e\u305b\u3093"
        : "\u8aad\u4e86\u3057\u305f\u672c\u306f\u3042\u308a\u307e\u305b\u3093";
      bookListEl.appendChild(empty);
    } else {
      const sorted = [...filtered].sort((a, b) => b.createdAt.localeCompare(a.createdAt));

      sorted.forEach((book) => {
        const card = document.createElement("div");
        card.className = "book-card" + (book.read ? " book-read" : "");

        const checkbox = createCheckbox(book.read, () => toggleBookRead(book.id));

        const info = document.createElement("div");
        info.className = "book-info";
        info.addEventListener("click", () => startEditBook(book.id, card));

        const titleEl = document.createElement("div");
        titleEl.className = "book-title";
        titleEl.textContent = book.title;
        info.appendChild(titleEl);

        if (book.memo) {
          const memoEl = document.createElement("div");
          memoEl.className = "book-memo";
          memoEl.textContent = book.memo;
          info.appendChild(memoEl);
        }

        const meta = document.createElement("div");
        meta.className = "book-meta";
        const d = new Date(book.createdAt);
        meta.textContent = `${d.getFullYear()}/${d.getMonth() + 1}/${d.getDate()} \u8ffd\u52a0`;
        info.appendChild(meta);

        const delBtn = document.createElement("button");
        delBtn.className = "delete-btn";
        delBtn.textContent = "\u00d7";
        delBtn.setAttribute("aria-label", "\u524a\u9664");
        delBtn.addEventListener("click", () => deleteBook(book.id));

        card.append(checkbox, info, delBtn);
        bookListEl.appendChild(card);
      });
    }

    const unreadCount = books.filter((b) => !b.read).length;
    const readCount = books.filter((b) => b.read).length;
    bookCountEl.textContent = `\u672a\u8aad ${unreadCount}\u518a \u30fb \u8aad\u4e86 ${readCount}\u518a`;
    bookFooter.className = books.length === 0 ? "footer hidden" : "footer";
  }

  bookFilterBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      bookFilterBtns.forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      bookFilter = btn.dataset.bookFilter;
      renderBooks();
    });
  });

  bookForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const title = bookTitleInput.value.trim();
    const memo = bookMemoInput.value.trim();
    if (title) {
      addBook(title, memo);
      bookTitleInput.value = "";
      bookMemoInput.value = "";
      bookTitleInput.focus();
    }
  });

  // =====================
  //  設定パネル（エクスポート/インポート）
  // =====================
  const settingsBtn = document.getElementById("settings-btn");
  const settingsOverlay = document.getElementById("settings-overlay");
  const settingsClose = document.getElementById("settings-close");
  const exportBtn = document.getElementById("export-btn");
  const importBtn = document.getElementById("import-btn");
  const importFile = document.getElementById("import-file");

  settingsBtn.addEventListener("click", () => {
    settingsOverlay.classList.remove("hidden");
  });

  settingsClose.addEventListener("click", () => {
    settingsOverlay.classList.add("hidden");
  });

  settingsOverlay.addEventListener("click", (e) => {
    if (e.target === settingsOverlay) settingsOverlay.classList.add("hidden");
  });

  // エクスポート
  exportBtn.addEventListener("click", () => {
    const data = {
      version: 3,
      exportDate: new Date().toISOString(),
      todos: JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]"),
      shopping: JSON.parse(localStorage.getItem(SHOPPING_KEY) || "[]"),
      diary: JSON.parse(localStorage.getItem(DIARY_KEY) || "[]"),
      recipes: JSON.parse(localStorage.getItem(RECIPE_KEY) || "[]"),
      books: JSON.parse(localStorage.getItem(BOOK_KEY) || "[]"),
    };
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    const dateStr = formatDate(new Date());
    a.download = `my-planner-backup-${dateStr}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    settingsOverlay.classList.add("hidden");
  });

  // インポート
  importBtn.addEventListener("click", () => {
    importFile.click();
  });

  importFile.addEventListener("change", (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const data = JSON.parse(ev.target.result);
        // バリデーション
        if (!data.version || !Array.isArray(data.todos) || !Array.isArray(data.shopping) || !Array.isArray(data.diary)) {
          alert("無効なバックアップファイルです。");
          return;
        }
        if (!confirm("現在のデータを上書きして復元しますか？")) return;
        localStorage.setItem(STORAGE_KEY, JSON.stringify(data.todos));
        localStorage.setItem(SHOPPING_KEY, JSON.stringify(data.shopping));
        localStorage.setItem(DIARY_KEY, JSON.stringify(data.diary));
        if (Array.isArray(data.recipes)) localStorage.setItem(RECIPE_KEY, JSON.stringify(data.recipes));
        if (Array.isArray(data.books)) localStorage.setItem(BOOK_KEY, JSON.stringify(data.books));
        // 再読み込み・再描画
        loadTodos();
        loadShopping();
        loadDiary();
        loadRecipes();
        loadBooks();
        renderCalendar();
        renderTodos();
        renderShopping();
        renderTimeline();
        renderRecipes();
        renderBooks();
        settingsOverlay.classList.add("hidden");
        alert("データを復元しました。");
      } catch (err) {
        console.error("Import failed:", err);
        alert("ファイルの読み込みに失敗しました。");
      }
    };
    reader.readAsText(file);
    importFile.value = "";
  });

  // =====================
  //  アラーム・通知機能
  // =====================
  function requestNotificationPermission() {
    if ("Notification" in window && Notification.permission === "default") {
      if (notificationBanner) notificationBanner.classList.remove("hidden");
    }
  }

  function showNotification(text) {
    if ("Notification" in window && Notification.permission === "granted") {
      new Notification("\u{1f514} TODOリマインダー", {
        body: text,
        icon: "icons/icon-192.png",
      });
    } else {
      // 通知許可がない場合はalertで通知
      alert("\u{1f514} " + text);
    }
  }

  // 通知バナーのイベント
  const notificationEnableBtn = document.getElementById("notification-enable-btn");
  const notificationBannerClose = document.getElementById("notification-banner-close");

  if (notificationEnableBtn) {
    notificationEnableBtn.addEventListener("click", () => {
      if ("Notification" in window) {
        Notification.requestPermission().then((permission) => {
          if (permission === "granted" || permission === "denied") {
            notificationBanner.classList.add("hidden");
          }
        });
      }
    });
  }

  if (notificationBannerClose) {
    notificationBannerClose.addEventListener("click", () => {
      notificationBanner.classList.add("hidden");
    });
  }

  function checkAlarms() {
    const now = new Date();
    const currentTime = `${String(now.getHours()).padStart(2, "0")}:${String(now.getMinutes()).padStart(2, "0")}`;
    const todayStr = formatDate(now);

    // 日付が変わったらalarmFiredをリセット
    if (todayStr !== lastCheckedDate) {
      todos.forEach((todo) => {
        if (todo.alarmFired) {
          todo.alarmFired = false;
        }
      });
      lastCheckedDate = todayStr;
    }

    let fired = false;
    todos.forEach((todo) => {
      if (todo.alarm && !todo.alarmFired && !todo.completed && todo.date === todayStr && todo.alarm <= currentTime) {
        todo.alarmFired = true;
        fired = true;
        showNotification(todo.text);
      }
    });

    if (fired) {
      saveTodos();
      renderTodos();
    }
  }

  // =====================
  //  Service Worker & 初期化
  // =====================

  if ("serviceWorker" in navigator) {
    navigator.serviceWorker.register("sw.js").catch((err) => {
      console.error("Service Worker registration failed:", err);
    });
  }

  loadTodos();
  loadShopping();
  loadDiary();
  loadRecipes();
  loadBooks();
  renderCalendar();
  renderTodos();
  renderShopping();

  // 通知許可リクエスト
  requestNotificationPermission();

  // アラームチェック: ページロード時に即座にチェック + 1分ごとにチェック
  checkAlarms();
  setInterval(checkAlarms, 60000);
})();
