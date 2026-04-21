function editButtonIcon(isActive) {
    const gearIcon = '<svg width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"></circle><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"></path></svg>';
    if (isActive) {
        return gearIcon;
    }
    return gearIcon;
}

function getEditConfirmModal() {
    return document.getElementById("admin-edit-confirm-modal");
}

function closeEditConfirmModal() {
    const modal = getEditConfirmModal();
    if (!modal) {
        return;
    }
    modal.classList.remove("active");
}

function openEditConfirmModal() {
    const modal = getEditConfirmModal();
    if (!modal) {
        return;
    }
    modal.classList.add("active");
}

let pendingTaskOrder = null;
let pendingTaskMutations = [];
let pendingLinksReorder = null;

function normalizeTaskOrder(taskIds) {
    if (!Array.isArray(taskIds)) {
        return [];
    }
    return taskIds.map((id) => String(id)).filter((id) => id.length > 0);
}

function collectTaskOrderFromDom() {
    const taskList = document.querySelector(".task-list");
    if (!taskList) {
        return [];
    }

    const cards = Array.from(taskList.querySelectorAll(".task-card:not(.add-task-card)"));
    const taskIds = cards.map((card) => card.getAttribute("data-real-id"));
    return normalizeTaskOrder(taskIds);
}

async function persistTaskOrder(taskIds) {
    return fetch("/api/v1/tasks/reorder", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ task_ids: taskIds }),
    });
}

function normalizeLinksReorderPayload(payload) {
    if (!payload || typeof payload !== "object") {
        return null;
    }

    const oldIndex = Number(payload.old_index);
    const newIndex = Number(payload.new_index);
    if (!Number.isInteger(oldIndex) || !Number.isInteger(newIndex)) {
        return null;
    }

    const normalized = {
        old_index: oldIndex,
        new_index: newIndex,
    };

    if (Array.isArray(payload.new_order)) {
        normalized.new_order = payload.new_order
            .map((value) => Number(value))
            .filter((value) => Number.isInteger(value));
    }

    return normalized;
}

async function persistLinksReorder(payload) {
    return fetch("/api/v1/links/reorder", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
    });
}

function normalizeTaskMutation(mutation) {
    if (!mutation || typeof mutation !== "object") {
        return null;
    }

    const url = typeof mutation.url === "string" ? mutation.url : "";
    const method = typeof mutation.method === "string" ? mutation.method.toUpperCase() : "";
    if (!url || !method) {
        return null;
    }

    const normalized = {
        url,
        method,
    };

    if (mutation.headers && typeof mutation.headers === "object") {
        normalized.headers = mutation.headers;
    }

    if (mutation.body !== undefined) {
        normalized.body = mutation.body;
    }

    if (mutation.tempId) {
        normalized.tempId = mutation.tempId;
    }

    return normalized;
}

async function persistTaskMutation(mutation) {
    const response = await fetch(mutation.url, {
        method: mutation.method,
        headers: mutation.headers,
        body: mutation.body,
    });
    if (!response.ok) {
        throw new Error("Не удалось сохранить изменения задачи");
    }
    
    if (mutation.method === 'POST' && mutation.tempId) {
        try {
            const data = await response.json();
            return { tempId: mutation.tempId, realId: data.id };
        } catch (e) {
            console.error("Ошибка парсинга ответа создания", e);
        }
    }
    return null;
}

async function persistPendingTaskMutations() {
    const idMap = {};
    if (!pendingTaskMutations.length) {
        return idMap;
    }

    for (const mutation of pendingTaskMutations) {
        const result = await persistTaskMutation(mutation);
        if (result && result.tempId && result.realId) {
            idMap[result.tempId] = result.realId;
        }
    }
    return idMap;
}

export function queueAdminTaskMutation(mutation) {
    const normalized = normalizeTaskMutation(mutation);
    if (!normalized) {
        throw new Error("Некорректная операция редактирования");
    }
    pendingTaskMutations.push(normalized);
}

export async function handleAdminTaskReorder(taskIds) {
    const normalizedIds = normalizeTaskOrder(taskIds);
    if (!normalizedIds.length) {
        return;
    }

    if (document.body.classList.contains("edit-mode-active")) {
        pendingTaskOrder = normalizedIds;
        return;
    }

    const response = await persistTaskOrder(normalizedIds);
    if (!response.ok) {
        throw new Error("Не удалось сохранить новый порядок задач");
    }
}

export async function handleAdminLinksReorder(payload) {
    const normalizedPayload = normalizeLinksReorderPayload(payload);
    if (!normalizedPayload) {
        throw new Error("Некорректные данные перестановки ссылок");
    }

    if (document.body.classList.contains("edit-mode-active")) {
        pendingLinksReorder = normalizedPayload;
        return;
    }

    const response = await persistLinksReorder(normalizedPayload);
    if (!response.ok) {
        throw new Error("Не удалось сохранить новый порядок ссылок");
    }
}

function setEditMode(isActive) {
    if (isActive) {
        document.body.classList.add("edit-mode-active");
        sessionStorage.setItem("currentEditPage", window.location.pathname);
    } else {
        document.body.classList.remove("edit-mode-active");
        sessionStorage.removeItem("currentEditPage");
    }

    updateEditModeUI();
    document.dispatchEvent(new Event("editModeToggled"));
}

export function updateEditModeUI() {
    const button = document.getElementById("global-edit-btn");
    if (!button) {
        return;
    }

    const isActive = document.body.classList.contains("edit-mode-active");
    button.innerHTML = editButtonIcon(isActive);
    if (isActive) {
        button.style.backgroundColor = "var(--color-green)";
        button.style.color = "white";
        return;
    }

    button.style.backgroundColor = "#f1f4f2";
    button.style.color = "var(--color-graphite)";
}

export function toggleEditMode() {
    const isActive = document.body.classList.contains("edit-mode-active");
    if (!isActive) {
        setEditMode(true);
        return;
    }

    openEditConfirmModal();
}

export async function confirmAdminEditChanges() {
    try {
        const idMap = await persistPendingTaskMutations();

        const sortableOrder =
            typeof window.getAdminTaskOrder === "function"
                ? normalizeTaskOrder(window.getAdminTaskOrder())
                : [];
        const domOrder = collectTaskOrderFromDom();
        const effectiveOrder = sortableOrder.length > 0 ? sortableOrder : domOrder;
        
        let mappedOrder = [];
        if (effectiveOrder.length > 0) {
            for (let id of effectiveOrder) {
                if (idMap[id]) {
                    mappedOrder.push(idMap[id]);
                } else if (!id.startsWith("pending-")) {
                    mappedOrder.push(id);
                }
            }
            pendingTaskOrder = mappedOrder;
        }

        if (pendingLinksReorder) {
            const linksResponse = await persistLinksReorder(pendingLinksReorder);
            if (!linksResponse.ok) {
                alert("Ошибка сохранения нового порядка!");
                return;
            }
        }

        if (pendingTaskOrder && pendingTaskOrder.length > 0) {
            const response = await persistTaskOrder(pendingTaskOrder);
            if (!response.ok) {
                alert("Ошибка сохранения нового порядка!");
                return;
            }
        }
    } catch (error) {
        console.error("Не удалось сохранить изменения", error);
        alert("Ошибка сохранения нового порядка!");
        return;
    }

    pendingTaskMutations = [];
    pendingLinksReorder = null;
    pendingTaskOrder = null;
    closeEditConfirmModal();
    setEditMode(false);
    window.location.reload();
}

export function cancelAdminEditChanges() {
    pendingTaskMutations = [];
    pendingLinksReorder = null;
    pendingTaskOrder = null;
    closeEditConfirmModal();
    setEditMode(false);
    window.location.reload();
}

function bindEditButtonHover() {
    const button = document.getElementById("global-edit-btn");
    if (!button) {
        return;
    }

    button.onmouseover = () => {
        if (!document.body.classList.contains("edit-mode-active")) {
            button.style.backgroundColor = "#e4ebe6";
        }
    };
    button.onmouseout = () => {
        if (!document.body.classList.contains("edit-mode-active")) {
            button.style.backgroundColor = "#f1f4f2";
        }
    };
}

function initEditModeState() {
    if (sessionStorage.getItem("currentEditPage") === window.location.pathname) {
        document.body.classList.add("edit-mode-active");
        updateEditModeUI();
        setTimeout(() => document.dispatchEvent(new Event("editModeToggled")), 50);
        return;
    }

    sessionStorage.removeItem("currentEditPage");
}

function init() {
    window.toggleEditMode = toggleEditMode;
    window.updateEditModeUI = updateEditModeUI;
    window.confirmAdminEditChanges = confirmAdminEditChanges;
    window.cancelAdminEditChanges = cancelAdminEditChanges;
    window.handleAdminTaskReorder = handleAdminTaskReorder;
    window.handleAdminLinksReorder = handleAdminLinksReorder;
    window.queueAdminTaskMutation = queueAdminTaskMutation;

    initEditModeState();
    bindEditButtonHover();

    const modal = getEditConfirmModal();
    if (modal) {
        modal.addEventListener("click", (event) => {
            if (event.target === modal) {
                closeEditConfirmModal();
            }
        });
    }

    document.addEventListener("keydown", (event) => {
        if (event.key === "Escape") {
            closeEditConfirmModal();
        }
    });
}

document.addEventListener("DOMContentLoaded", init);
