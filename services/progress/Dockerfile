# Build from the repo ROOT so the shared schemas package is in context:
#   docker build -f services/progress/Dockerfile -t sfc-progress .
FROM python:3.12-slim

ENV PYTHONUNBUFFERED=1 \
    PYTHONDONTWRITEBYTECODE=1 \
    PIP_NO_CACHE_DIR=1

WORKDIR /app

# Install the shared schemas package first, then the service itself.
COPY shared/schemas /opt/sfc/schemas
COPY services/progress /app
RUN pip install --upgrade pip \
    && pip install /opt/sfc/schemas \
    && pip install .

EXPOSE 8000
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
