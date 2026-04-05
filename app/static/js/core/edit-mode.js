function editButtonIcon(isActive) {
    const gearIcon = '<svg width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"></circle><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"></path></svg>';
    if (isActive) {
        return gearIcon;
    }
    return gearIcon;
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
    document.body.classList.toggle("edit-mode-active");

    if (document.body.classList.contains("edit-mode-active")) {
        sessionStorage.setItem("currentEditPage", window.location.pathname);
    } else {
        sessionStorage.removeItem("currentEditPage");
    }

    updateEditModeUI();
    document.dispatchEvent(new Event("editModeToggled"));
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

    initEditModeState();
    bindEditButtonHover();
}

document.addEventListener("DOMContentLoaded", init);
