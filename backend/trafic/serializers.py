from rest_framework import serializers
from .models import Camera, Video, Passage

class CameraSerializer(serializers.ModelSerializer):
    class Meta:
        model = Camera
        fields = '__all__'

class VideoSerializer(serializers.ModelSerializer):
    camera_nom = serializers.CharField(source='camera.nom', read_only=True)

    class Meta:
        model = Video
        fields = '__all__'

class PassageSerializer(serializers.ModelSerializer):
    class Meta:
        model = Passage
        fields = '__all__'
