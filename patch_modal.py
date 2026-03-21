import re

with open('app/templates/variants.html', 'r') as f:
    content = f.read()

# Replace the modal opening
content = re.sub(
    r"document\.getElementById\('addVariantModal'\)\.style\.display = 'flex';",
    r"document.getElementById('addVariantModal').style.display = 'flex'; document.getElementById('addVariantModal').style.opacity = '1';",
    content
)

# Replace the modal closing
content = re.sub(
    r"document\.getElementById\('addVariantModal'\)\.style\.display = 'none';",
    r"document.getElementById('addVariantModal').style.display = 'none'; document.getElementById('addVariantModal').style.opacity = '0';",
    content
)

with open('app/templates/variants.html', 'w') as f:
    f.write(content)
