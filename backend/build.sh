#!/usr/bin/env bash
set -o errexit

cd "$(dirname "$0")"

python -m pip install -r requirements-render.txt
python manage.py collectstatic --no-input
python manage.py migrate
