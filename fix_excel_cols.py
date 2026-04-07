import pandas as pd

file_path = "import_data/3_kr/3_kr.xlsx"
df = pd.read_excel(file_path)
df.rename(columns={"Картинки": "Картинка", "Ответы": "Ответ"}, inplace=True)
df.to_excel(file_path, index=False)
