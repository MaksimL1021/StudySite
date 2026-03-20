import cv2
import sys

image_path = sys.argv[1]
try:
    img = cv2.imread(image_path)
    if img is None:
        print(f"Cannot load image {image_path}")
        sys.exit(1)
        
    h, w, _ = img.shape
    # sample at center
    bg_pixel = img[10, w//2]
    # search for darkest pixel (text)
    min_sum = 1000
    dark_pixel = None
    for y in range(h):
        for x in range(w):
            s = int(img[y,x][0]) + int(img[y,x][1]) + int(img[y,x][2])
            if s < min_sum:
                min_sum = s
                dark_pixel = img[y,x]
                
    border_pixel = img[h//2, 10]
    
    print("BG (BGR):", bg_pixel)
    print("Dark (BGR):", dark_pixel)
    print("Border (BGR):", border_pixel)
except Exception as e:
    print(e)
