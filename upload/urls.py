from django.urls import path
from .import views

urlpatterns = [
    path('', views.upload, name='upload'),
    path('results/', views.display_results, name='results')
]
