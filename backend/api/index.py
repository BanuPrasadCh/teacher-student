import sys
import os
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from app.main import app

# Vercel invokes this file as a serverless function.
# The `app` export is the FastAPI ASGI application.
