from django.shortcuts import render, redirect
from models import inference 
from .utils import check_valid_data

# Create your views here.
def upload(request):
    if request.method == 'POST':
        image = request.FILES.get('image')
        text = request.POST.get('text')
        
        if check_valid_data(image, text):
            
            results = inference(image, text)
            
            return render(request, 'upload/result.html', {'results': results})
        
    return render(request, "upload/upload.html")


def display_results(request):
    return render(request, 'upload/result.html')