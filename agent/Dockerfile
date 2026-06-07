FROM python:3.12-slim

WORKDIR /app

RUN apt-get update && apt-get install -y --no-install-recommends \
    ffmpeg \
 && rm -rf /var/lib/apt/lists/*

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY . .

# `start` is the LiveKit Agents worker entrypoint — it long-polls LiveKit Cloud
# for room dispatches and spins up a session per call.
CMD ["python", "main.py", "start"]
