#!/usr/bin/env bash
APP_DIR="/home/noir/.gemini/antigravity/scratch/reverie_ui"
PORT=8080

# 1. Verify if server is already running on port 8080
if ! curl -s -m 0.5 -I "http://localhost:${PORT}" >/dev/null 2>&1; then
    # Try systemd user service first
    if command -v systemctl >/dev/null 2>&1; then
        systemctl --user start studio-ui.service 2>/dev/null
    fi

    # If still not running, spawn standalone background server
    if ! curl -s -m 0.5 -I "http://localhost:${PORT}" >/dev/null 2>&1; then
        nohup /usr/bin/python3 -m http.server ${PORT} --directory "${APP_DIR}" >/dev/null 2>&1 &
        disown
        for _ in {1..25}; do
            if curl -s -m 0.3 -I "http://localhost:${PORT}" >/dev/null 2>&1; then
                break
            fi
            sleep 0.04
        done
    fi
fi

# 2. Launch in standalone PWA application mode
if curl -s -m 0.5 -I "http://localhost:${PORT}" >/dev/null 2>&1; then
    exec google-chrome --app="http://localhost:${PORT}" --name=Studio --class=Studio "$@"
else
    # Fallback to direct file mode
    exec google-chrome --app="file://${APP_DIR}/index.html" --name=Studio --class=Studio "$@"
fi
