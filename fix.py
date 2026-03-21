with open('app/templates/variants.html', 'r') as f:
    text = f.read()
text = text.replace("style.opacity = '1'; document.getElementById('addVariantModal').style.opacity = '1';", "style.opacity = '1';")
text = text.replace("style.opacity = '0'; document.getElementById('addVariantModal').style.opacity = '0';", "style.opacity = '0';")
with open('app/templates/variants.html', 'w') as f:
    f.write(text)
