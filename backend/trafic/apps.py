from django.apps import AppConfig


class TraficConfig(AppConfig):
    default_auto_field = 'django.db.models.BigAutoField'
    name = 'trafic'

    def ready (self):
        from . import signals
