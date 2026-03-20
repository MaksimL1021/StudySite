import sys
with open('app/api/v1/endpoints/tasks.py', 'r', encoding='utf-8') as f:
    backend = f.read()
val = """    has_text = bool(text and text.strip())
    has_image = bool(image and image.filename and image.filename.strip())
    if has_text and has_image:
        raise HTTPException(status_code=400, detail='Укажите либо текст задания, либо фотографию. Оба варианта одновременно прикреплять нельзя.')
    if not has_text and not has_image:
        raise HTTPException(status_code=400, detail='Необходимо указать текст задания или прикрепить фотографию.')
"""
idx = backend.find('    image_filename = None')
if idx != -1 and 'has_text =' not in backend:
