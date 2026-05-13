from PIL import Image

def check_valid_data(image_file, text):
    try:
        Image.open(image_file)
    except Exception as e:
        print(e)
        
        return False
    
    if len(text) == 0:
        print("Text must not be empty!")
    
    return True