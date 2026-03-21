modal = """
<!-- Edit Task Modal -->
<div id="editTaskModal" class="modal-overlay">
    <div class="modal-content">
        <h2>Редактировать текст задачи</h2>
        <form id="editTaskForm">
            <input type="hidden" id="editTaskId" name="task_id" value="">
            
            <div class="form-group">
                <label>Текст (необязательно, если есть фото)</label>
                <textarea id="editTaskText" name="text" rows="5"></textarea>
            </div>
            
            <div class="form-group">
                <label>Ответ</label>
                <input type="text" id="editTaskAnswer" name="answer">
            </div>
            
            <div class="form-actions">
                <button type="button" class="btn btn-secondary" onclick="closeEditTaskModal()">Отмена</button>
                <button type="submit" class="btn btn-primary">Сохранить</button>
            </div>
        </form>
    </div>
</div>

<script>
function closeEditTaskModal() {
    document.getElementById('editTaskModal').classList.remove('active');
    document.getElementById('editTaskForm').reset();
}

document.getElementById('editTaskForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const formData = new FormData(e.target);
    const taskId = document.getElementById('editTaskId').value;
    
    try {
        const res = await fetch('/api/v1/tasks/' + taskId, {
            method: 'PUT',
            body: formData
        });
        
        if(res.ok) {
            window.location.reload();
        } else {
            const data = await res.json();
            alert('Ошибка сервера: ' + (data.detail || 'Неизвестная ошибка'));
        }
    } catch(err) {
        console.error(err);
        alert('Ошибка сети при сохранении задачи');
    }
});
</script>
"""

with open('app/templates/admin/inline_editor.html', 'a', encoding='utf-8') as f:
    f.write(modal)