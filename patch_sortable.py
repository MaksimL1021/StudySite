import re

with open('app/templates/admin/inline_editor.html', 'r', encoding='utf-8') as f:
    text = f.read()

script_tag = '<script src="https://cdn.jsdelivr.net/npm/sortablejs@latest/Sortable.min.js"></script>'
if script_tag not in text:
    text = text.replace('</style>', '</style>\n' + script_tag)

toggle_logic = """
let taskSortable = null;

function enableDragAndDrop() {
    const taskList = document.querySelector('.task-list');
    if (!taskList) return;
    
    if (typeof Sortable !== 'undefined') {
        taskSortable = new Sortable(taskList, {
            handle: '.admin-drag-handle',
            animation: 150,
            ghostClass: 'sortable-ghost',
            onEnd: async function () {
                const cards = Array.from(taskList.querySelectorAll('.task-card:not(.add-task-card)'));
                const newIds = cards.map(c => c.getAttribute('data-real-id')).filter(id => id);
                
                try {
                    const res = await fetch('/api/v1/tasks/reorder', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ task_ids: newIds })
                    });
                    if (!res.ok) {
                        alert('Ошибка сохранения нового порядка!');
                    } else {
                        window.location.reload();
                    }
                } catch(err) {
                    console.error('Ошибка сети при сортировке', err);
                }
            }
        });
    }
}

function disableDragAndDrop() {
    if (taskSortable) {
        taskSortable.destroy();
        taskSortable = null;
    }
}
"""

if 'taskSortable = null' not in text:
    text = text.replace('<script>', '<script>\n' + toggle_logic)
    text = text.replace("document.body.classList.add('edit-mode-active');", "document.body.classList.add('edit-mode-active');\n        enableDragAndDrop();")
    text = text.replace("document.body.classList.remove('edit-mode-active');", "document.body.classList.remove('edit-mode-active');\n        disableDragAndDrop();")

with open('app/templates/admin/inline_editor.html', 'w', encoding='utf-8') as f:
    f.write(text)
print("Injected SortableJS UI capability")
