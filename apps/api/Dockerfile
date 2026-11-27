FROM python:3.13-slim
WORKDIR /app
COPY pyproject.toml ./
COPY src ./src
RUN pip install --no-cache-dir .
CMD ["sh", "-c", "python -m hua_assess.seed && uvicorn hua_assess.main:app --host 0.0.0.0 --port 8000"]

