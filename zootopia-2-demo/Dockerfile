FROM python:3.12-slim
WORKDIR /app
COPY server.py index.html about.html contact.html privacy.html terms.html ./
COPY css/ ./css/
COPY js/ ./js/
COPY assets/ ./assets/
ENV HOST=0.0.0.0 PORT=8000
EXPOSE 8000
CMD ["python", "server.py"]
