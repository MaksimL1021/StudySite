import glob
import os

html_to_insert = """
            {% if user and user.role == 'admin' %}
            <button onclick="toggleEditMode()" class="pill" id="global-edit-btn" style="background: #f1f4f2; color: var(--color-graphite); font-weight: 700; border: none; cursor: pointer; height: 40px; padding: 0 20px; font-size: 0.95rem; display: inline-flex; align-items: center; justify-content: center; gap: 8px; border: 2px solid transparent; transition: all 0.2s; margin-right: 15px;">
                <svg width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">
                    <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path>
                    <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path>
                </svg> Изменить
            </button>
            {% endif %}
            <button class="finish-btn" """

# Find all HTML files inside dz/ and kr/
templates = glob.glob(os.path.join("app", "templates", "dz", "*.html")) + \
            glob.glob(os.path.join("app", "templates", "kr", "*.html"))

for file_path in templates:
    with open(file_path, "r", encoding="utf-8") as f:
        content = f.read()
        
    if "global-edit-btn" not in content:
        # We replace the button tag while re-inserting it so that the new button is placed immediately before
        content = content.replace('<button class="finish-btn"', html_to_insert)
        
        with open(file_path, "w", encoding="utf-8") as f:
            f.write(content)
        print(f"Patched: {file_path}")
    else:
        print(f"Skipped: {file_path} (Already patched)")
