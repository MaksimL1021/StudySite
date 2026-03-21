import re

with open('app/templates/admin.html', 'r', encoding='utf-8') as f:
    text = f.read()

bad = """

        } catch (err) {
            msg.style.color = '#c0392b';
            msg.textContent = err.message;
        }
    });

    // Delete user"""

good = """
    // Delete user"""

text = text.replace(bad, good)

# Also fix the Jinja error that I might have missed earlier
if "{% endfor %}" not in text:
    print("Warning: endfor not found")

with open('app/templates/admin.html', 'w', encoding='utf-8') as f:
    f.write(text)
