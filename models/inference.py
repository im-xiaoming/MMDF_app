from ruamel.yaml import YAML
import torch
from transformers import BertTokenizerFast
from MMDF_.models.HAMMER import HAMMER
from MMDF_.utils import text_input_adjust_inference, AttrDict, load_checkpoint
from PIL import Image
import torchvision.transforms as transforms
from .import utils


_ARGS = {
    "config": "configs/test.yaml",
    "checkpoint": "models/checkpoints/checkpoint_38.pth",
    'resume': False,
    "text_encoder": "bert-base-uncased",
    "device": "cuda",
}

_cache = {}


normalize = transforms.Normalize((0.48145466, 0.4578275, 0.40821073), (0.26862954, 0.26130258, 0.27577711))
denormalize = transforms.Normalize(
    mean=[-0.48145466/0.26862954,
        -0.4578275/0.26130258,
        -0.40821073/0.27577711],
    std=[1/0.26862954,
        1/0.26130258,
        1/0.27577711]
)


def _get_model():
    if _cache:
        return _cache['model'], _cache['tokenizer'], _cache['test_transform'], _cache['device']

    args = AttrDict(_ARGS)
    yaml = YAML(typ='safe')

    with open(args.config, 'r') as f:
        config = yaml.load(f)

    device = torch.device(args.device)

    tokenizer = BertTokenizerFast.from_pretrained(args.text_encoder)
    model = HAMMER(args=args, config=config, text_encoder=args.text_encoder, tokenizer=tokenizer, init_deit=True)
    model = model.to(device)
    load_checkpoint(args, model, None, None)

    test_transform = transforms.Compose([
        transforms.Resize((config['image_res'], config['image_res']), interpolation=Image.BICUBIC),
        transforms.ToTensor(),
        normalize,
    ])

    _cache['model'] = model
    _cache['tokenizer'] = tokenizer
    _cache['test_transform'] = test_transform
    _cache['device'] = device

    return model, tokenizer, test_transform, device


def inference(image, text):
    model, tokenizer, test_transform, device = _get_model()

    image = Image.open(image).convert('RGB')
    W, H = image.size

    image = test_transform(image).to(device).unsqueeze(0)
    text_input = tokenizer([text], max_length=128, truncation=True, add_special_tokens=True, return_attention_mask=True, return_token_type_ids=False)
    text_input, _ = text_input_adjust_inference(text_input, device)

    model.eval()
    with torch.no_grad():
        logits_real_fake, logits_multicls, output_coord, logits_tok = model(image, None, text_input, None, None, is_train=False)

    # GET LABEL
    pred_label = utils.get_pred_label(logits_real_fake)
    multi_label = utils.get_muti_label(torch.sigmoid(logits_multicls) > 0.5)
    bbox_img = utils.get_box_image(image, denormalize, output_coord, W, H)
    pred_str = utils.get_pred_str(tokenizer, text_input, text, logits_tok.argmax(dim=-1))
    
    return {
        "pred_label": pred_label, # real or fake
        "img_label": ' '.join([x for x in multi_label.split('&') if 'face' in x]),
        'text_label': ' '.join([x for x in multi_label.split('&') if 'text' in x]),
        "bbox_img": bbox_img, # img
        "pred_str": pred_str # string
    }