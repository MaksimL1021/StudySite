import sys, re
text = open("app/templates/base.html").read()
match = re.search(r"function finishTest\(\) \{.*?(?=</script>)", text, re.DOTALL)
if match:
    s = match.group(0)
    print("Found finishTest. Length:", len(s))
    # Remove strings and regexes
    s = re.sub(r"\"(?:\\\"|[^\"])*\"", "", s)
    s = re.sub(r"\'(?:\\\'|[^\'])*\'", "", s)
    s = re.sub(r"\`(?:\\\`|[^\`])*\`", "", s)
    # Remove comments
    s = re.sub(r"//.*", "", s)
    s = re.sub(r"/\*.*?\*/", "", s, flags=re.DOTALL)
    print("Braces:", s.count("{"), s.count("}"))
    print("Parens:", s.count("("), s.count(")"))
    print("Brackets:", s.count("["), s.count("]"))
else:
    print("Not found")
