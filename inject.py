import re

with open('app/templates/admin/inline_editor.html', 'r', encoding='utf-8') as f:
    content = f.read()

# We look for "const deleteBtn = document.createElement('button');"
# and we insert our edit button creation logic right before it.

edit_btn_logic = """
            // Кнопка редактирования
            const editBtn = document.createElement('button');
            editBtn.innerHTML = '✏️';
            editBtn.className = 'edit-task-btn';
            editBtn.style.position = 'absolute';
            editBtn.style.top = '10px';
            editBtn.style.right = '45px';
            editBtn.style.background = 'none';
            editBtn.style.border = 'none';
            editBtn.style.fontSize = '1.2rem';
            editBtn.style.cursor = 'pointer';
            editBtn.style.zIndex = '10';
            
            editBtn.addEventListener('click', (e) => {
                e.preventDefault();
                e.stopPropagation();
                // extract task ID
                const taskId = card.getAttribute('data-task-id');
                // find content elements
                // It looks like text might be inside .task-text
                let taskText = '';
                const textEl = card.querySelector('.task-text');
                if(textEl) {
                    taskText = textEl.innerText.trim();
                }
                
                document.getElementById('editTaskId').value = taskId;
                document.getElementById('editTaskText').value = taskText;
                document.getElementById('editTaskAnswer').value = ''; // Since we can't reliably get the old answer from DOM, user can fill it or we can fetch it, let's keep it simple
                
                document.getElementById('editTaskModal').classList.add('active');
            });
            card.appendChild(editBtn);

"""

target = "const deleteBtn = document.createElement('button');"

if target in content and "edit-task-btn" not in content:
    content = content.replace(target, edit_btn_logic + target)
    with open('app/templates/admin/inline_editor.html', 'w', encoding='utf-8') as f:
        f.write(content)
    print("Injected edit button.")
else:
    print("Skipped injection.")
