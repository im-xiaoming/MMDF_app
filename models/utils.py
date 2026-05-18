from MMDF_.tools.multilabel_metrics import get_multi_label_inference
import numpy as np
import cv2
from uuid import uuid4
import os
import base64
from io import BytesIO
from PIL import Image
from django.utils.safestring import mark_safe



def get_muti_label(pred_cls):
    return get_multi_label_inference(pred_cls.squeeze(0).cpu())


def get_pred_label(logits_real_fake):
    pred_label = int(logits_real_fake.argmax(dim=-1))
    if pred_label == 0:
        return 'real'
    return 'fake'


def get_box_image(image, denormalize, pred_bbox, W, H):
    denorm_image = denormalize(image)
    clip_image = denorm_image.clamp(0, 1)

    H_, W_ = clip_image.shape[-2:] 

    cx, cy, w, h = pred_bbox[0]
    x1 = int((cx - w/2) * W_)
    y1 = int((cy - h/2) * H_)
    x2 = int((cx + w/2) * W_)
    y2 = int((cy + h/2) * H_)


    img = clip_image.squeeze(0).permute(1, 2, 0).cpu().numpy()
    img = (img * 255).clip(0, 255).astype(np.uint8)
    img = np.ascontiguousarray(img)

    cv2.rectangle(img, (x1, y1), (x2, y2), (0, 255, 0), 2)
    
    image_resized = cv2.resize(
        img,
        (W, H),
        interpolation=cv2.INTER_CUBIC
    )
    
    id = str(uuid4())
    os.makedirs('results', exist_ok=True)
    path = os.path.join('results', id + '.png')
    cvt_img = cv2.cvtColor(image_resized, cv2.COLOR_RGB2BGR)
    cv2.imwrite(path, cvt_img)
    
    buffer = BytesIO()
    image_pil = Image.fromarray(image_resized.astype('uint8'))
    image_pil.save(buffer, format='PNG')
    
    img_str = base64.b64encode(buffer.getvalue()).decode()
    
    return img_str


def get_pred_str(tokenizer, text_input, text, pred_tok):
    tokens = tokenizer.convert_ids_to_tokens(text_input['input_ids'][0])
    pred_tok = pred_tok[0]

    tokens = tokens[1:-1]
    for i, (token, tok) in enumerate(zip(tokens, pred_tok)):
        if tok == 1:
            tokens[i] = tokens[i].upper()
            
    pred = tokenizer.convert_tokens_to_string(tokens)

    words = []
    for word_pred, word in zip(pred.split(), text.split()):
        if word_pred.isupper():
            words.append('<span class="fake-word">' + word + '</span>')
        else:
            words.append(word)

    return mark_safe(' '.join(words))