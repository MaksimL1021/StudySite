with open('/Users/nikitaivashov/Documents/Site/StudySite/app/templates/number_detail.html', 'r', encoding='utf-8') as f:
    text = f.read()
text = text.replace('Задание №{{ number }}', '№{{ number }} {{ desc }}')
with open('/Users/nikitaivashov/Documents/Site/StudySite/app/templates/number_detail.html', 'w', encoding='utf-8') as f:
    f.write(text)
