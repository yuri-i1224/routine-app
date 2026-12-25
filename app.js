
// =========================
// 基本設定
// =========================

const STORAGE_KEY = "routine-tasks-v1";

const $ = (id) => document.getElementById(id);

let tasks = loadTasks();
let toastTimer;


// =========================
// 日付の処理
// =========================

function getDateString(date = new Date()) {
    const year = date.getFullYear();

    const month = String(
        date.getMonth() + 1
    ).padStart(2, "0");

    const day = String(
        date.getDate()
    ).padStart(2, "0");

    return `${year}-${month}-${day}`;
}

function addDays(date, days) {
    const result = new Date(date);
    result.setDate(result.getDate() + days);
    return result;
}

function formatDate(dateString) {
    const date = new Date(
        dateString + "T00:00:00"
    );

    return date.toLocaleDateString("ja-JP", {
        month: "numeric",
        day: "numeric",
        weekday: "short"
    });
}

function getDaysDifference(dateString) {
    const today = getDateString();

    const target = Date.parse(
        dateString + "T00:00:00Z"
    );

    const current = Date.parse(
        today + "T00:00:00Z"
    );

    return Math.round(
        (target - current) / 86400000
    );
}


// =========================
// データの読み込み・保存
// =========================

function loadTasks() {
    try {
        const saved = localStorage.getItem(
            STORAGE_KEY
        );

        const data = saved ? JSON.parse(saved) : [];

        if (!Array.isArray(data)) {
            throw new Error("Invalid data");
        }

        return data;

    } catch (error) {
        console.error(error);

        alert(
            "保存データを読み込めませんでした。"
            + "データ保護のため編集を停止します。"
        );

        throw error;
    }
}

function saveTasks(nextTasks) {
    try {
        localStorage.setItem(
            STORAGE_KEY,
            JSON.stringify(nextTasks)
        );

        tasks = nextTasks;
        return true;

    } catch (error) {
        console.error(error);
        alert("データを保存できませんでした。");
        return false;
    }
}


// =========================
// メッセージ表示
// =========================

function showToast(message) {
    const toast = $("toast");

    clearTimeout(toastTimer);

    toast.textContent = message;
    toast.hidden = false;

    toastTimer = setTimeout(() => {
        toast.hidden = true;
    }, 2500);
}


// =========================
// タスクカードの作成
// =========================

function createTaskCard(task) {

    const card = document.createElement("div");
    card.className = "task-card";

    // アイコン
    const icon = document.createElement("div");
    icon.className = "task-icon";
    icon.textContent = task.icon;
    icon.style.backgroundColor = task.color;

    // タスク情報
    const info = document.createElement("div");
    info.className = "task-info";

    const name = document.createElement("p");
    name.className = "task-name";
    name.textContent = task.name;

    const detail = document.createElement("p");
    detail.className = "task-detail";

    const difference = getDaysDifference(
        task.nextDate
    );

    if (difference < 0) {
        detail.textContent =
            `${Math.abs(difference)}日超過`;

        detail.classList.add("is-overdue");

    } else if (difference === 0) {
        detail.textContent = "今日";

    } else if (difference === 1) {
        detail.textContent = "明日";

    } else {
        detail.textContent =
            formatDate(task.nextDate);
    }

    info.append(name, detail);

    // 編集ボタン
    const editButton =
        document.createElement("button");

    editButton.className = "task-edit-button";
    editButton.textContent = "⋯";

    editButton.setAttribute(
        "aria-label",
        `${task.name}を編集`
    );

    editButton.addEventListener("click", () => {
        openTaskDialog(task);
    });

    // 完了ボタン（仮実装）
    const completeButton =
        document.createElement("button");

    completeButton.className =
        "task-complete-button";

    completeButton.setAttribute(
        "aria-label",
        `${task.name}の完了`
    );

    completeButton.addEventListener("click", () => {
        showToast("完了機能は今後実装します");
    });

    card.append(
        icon,
        info,
        editButton,
        completeButton
    );

    return card;
}


// =========================
// タスク一覧の表示
// =========================

function renderTaskList(elementId, list) {

    const container = $(elementId);
    container.replaceChildren();

    if (list.length === 0) {

        const empty =
            document.createElement("div");

        empty.className = "empty-state";
        empty.textContent = "タスクはありません";

        container.appendChild(empty);
        return;
    }

    list.forEach(task => {
        container.appendChild(
            createTaskCard(task)
        );
    });
}


// =========================
// ダッシュボードの更新
// =========================

function render() {

    const now = new Date();
    const today = getDateString(now);

    const nextWeek = getDateString(
        addDays(now, 7)
    );

    $("current-date").textContent =
        now.toLocaleDateString("ja-JP", {
            month: "long",
            day: "numeric",
            weekday: "long"
        });

    const sorted = [...tasks].sort((a, b) =>
        a.nextDate.localeCompare(b.nextDate)
    );

    const active = sorted.filter(task =>
        !task.paused
    );

    const overdue = active.filter(task =>
        task.nextDate < today
    );

    const todayTasks = active.filter(task =>
        task.nextDate === today
    );

    const upcoming = active.filter(task =>
        task.nextDate > today &&
        task.nextDate <= nextWeek
    );

    $("overdue-count").textContent =
        overdue.length;

    $("today-count").textContent =
        todayTasks.length;

    $("completed-count").textContent = 0;

    renderTaskList("overdue-list", overdue);
    renderTaskList("today-list", todayTasks);
    renderTaskList("upcoming-list", upcoming);
    renderTaskList("all-task-list", sorted);
}


// =========================
// タスク登録・編集画面
// =========================

function openTaskDialog(task = null) {

    $("task-form").reset();

    $("dialog-title").textContent =
        task ? "タスクを編集" : "タスクを追加";

    $("task-id").value =
        task?.id || "";

    $("task-name").value =
        task?.name || "";

    $("task-icon").value =
        task?.icon || "⭐";

    $("task-color").value =
        task?.color || "#80c9a0";

    $("task-date").value =
        task?.nextDate || getDateString();

    $("task-memo").value =
        task?.memo || "";

    $("delete-task-button").hidden = !task;

    $("task-dialog").showModal();
}


// =========================
// タスクの登録・更新
// =========================

$("task-form").addEventListener("submit", event => {

    event.preventDefault();

    const id = $("task-id").value;
    const name = $("task-name").value.trim();

    if (!name) {
        showToast("タスク名を入力してください");
        return;
    }

    const values = {
        name: name,
        icon: $("task-icon").value,
        color: $("task-color").value,
        nextDate: $("task-date").value,
        memo: $("task-memo").value.trim(),
        updatedAt: new Date().toISOString()
    };

    let nextTasks;

    if (id) {

        // 既存タスクを更新
        nextTasks = tasks.map(task =>
            task.id === id
                ? { ...task, ...values }
                : task
        );

    } else {

        // 新しいタスクを登録
        nextTasks = [...tasks, {
            id: crypto.randomUUID(),
            ...values,
            createdAt: new Date().toISOString(),
            paused: false,
            history: []
        }];
    }

    if (!saveTasks(nextTasks)) return;

    $("task-dialog").close();
    render();

    showToast(
        id ? "タスクを更新しました"
           : "タスクを追加しました"
    );
});


// =========================
// タスクの削除
// =========================

$("delete-task-button").addEventListener(
    "click", () => {

        const id = $("task-id").value;

        const task = tasks.find(
            item => item.id === id
        );

        if (!task) return;

        const confirmed = confirm(
            `「${task.name}」を削除しますか？`
        );

        if (!confirmed) return;

        const nextTasks = tasks.filter(
            item => item.id !== id
        );

        if (!saveTasks(nextTasks)) return;

        $("task-dialog").close();
        render();

        showToast("タスクを削除しました");
    }
);


// =========================
// ボタンの設定
// =========================

$("add-task-button").addEventListener(
    "click", () => {
        openTaskDialog();
    }
);

$("cancel-task-button").addEventListener(
    "click", () => {
        $("task-dialog").close();
    }
);

$("settings-button").addEventListener(
    "click", () => {
        showToast("設定機能は今後実装します");
    }
);


// =========================
// 日付変更時の画面更新
// =========================

document.addEventListener(
    "visibilitychange", () => {
        if (!document.hidden) {
            render();
        }
    }
);

setInterval(render, 60000);


// =========================
// 初期表示
// =========================

render();
