from rest_framework import serializers
from django.contrib.auth.models import User
from .models import Camera, Video, Passage


class ProfilUtilisateurSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ("username", "first_name", "last_name")
        extra_kwargs = {
            "username": {"required": False},
            "first_name": {"required": False},
            "last_name": {"required": False},
        }

    def validate_username(self, value):
        username = value.strip()
        if not username:
            raise serializers.ValidationError("Le nom d'utilisateur est requis.")
        if User.objects.filter(username__iexact=username).exclude(pk=self.instance.pk).exists():
            raise serializers.ValidationError("Ce nom d'utilisateur est déjà utilisé.")
        return username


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
