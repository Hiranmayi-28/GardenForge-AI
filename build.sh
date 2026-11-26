#!/usr/bin/env bash
set -euo pipefail
pip install -r requirements.txt
npm --prefix web install
npm --prefix web run build
echo "Build complete. Start unified server with: python run.py"
