function editButtonIcon(isActive) {
    if (isActive) {
        return '<svg width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M20 6L9 17l-5-5"></path></svg> Готово';
    }
    return '<svg width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg> Изменить';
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
