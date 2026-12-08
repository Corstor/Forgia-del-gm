#!/usr/bin/env bash
# Starts Forgia del GM on Linux/macOS.
# If Node.js >= 18 is not installed, downloads a portable copy into ./.node
# (no admin rights needed, nothing is installed system-wide).
set -euo pipefail
cd "$(dirname "$0")"

NODE_MAJOR=22                      # Node.js line to download when none is installed
MIN_MAJOR=18                       # Oldest Node.js major version the server supports
LOCAL_NODE_DIR="$PWD/.node"
PORT="${PORT:-8080}"
URL="http://localhost:${PORT}"

TMP_DIR=""                         # Scratch directory used while downloading Node.js
# Removes the scratch directory, if any. Also runs on errors, via the EXIT trap below.
cleanup() {
  if [ -n "$TMP_DIR" ]; then rm -rf "$TMP_DIR"; TMP_DIR=""; fi
}
trap cleanup EXIT

# Prints the major version of the `node` found on PATH, or 0 if there is none.
node_major() {
  if command -v node >/dev/null 2>&1; then
    node -p "process.versions.node.split('.')[0]" 2>/dev/null || echo 0
  else
    echo 0
  fi
}

# Downloads URL $1 into file $2, using curl or wget.
fetch() {
  if command -v curl >/dev/null 2>&1; then
    curl -fsSL "$1" -o "$2"
  elif command -v wget >/dev/null 2>&1; then
    wget -q "$1" -O "$2"
  else
    echo "Neither curl nor wget is available: install one of them, or install Node.js from https://nodejs.org" >&2
    exit 1
  fi
}

# Prints the SHA-256 of file $1.
sha256_of() {
  if command -v sha256sum >/dev/null 2>&1; then
    sha256sum "$1" | cut -d' ' -f1
  else
    shasum -a 256 "$1" | cut -d' ' -f1
  fi
}

# Downloads the latest Node.js $NODE_MAJOR.x build for this OS/CPU into ./.node,
# checking the SHA-256 published by nodejs.org.
download_node() {
  local os arch base file expected actual
  case "$(uname -s)" in
    Linux)  os=linux ;;
    Darwin) os=darwin ;;
    *) echo "Unsupported OS: $(uname -s). Install Node.js from https://nodejs.org" >&2; exit 1 ;;
  esac
  case "$(uname -m)" in
    x86_64|amd64)  arch=x64 ;;
    arm64|aarch64) arch=arm64 ;;
    armv7l)        arch=armv7l ;;
    *) echo "Unsupported CPU: $(uname -m). Install Node.js from https://nodejs.org" >&2; exit 1 ;;
  esac

  base="https://nodejs.org/dist/latest-v${NODE_MAJOR}.x"
  TMP_DIR="$(mktemp -d)"

  fetch "$base/SHASUMS256.txt" "$TMP_DIR/SHASUMS256.txt"
  file="$(grep -o "node-v[0-9.]*-${os}-${arch}\.tar\.gz" "$TMP_DIR/SHASUMS256.txt" | head -1 || true)"
  if [ -z "$file" ]; then
    echo "No Node.js ${NODE_MAJOR}.x build found for ${os}-${arch}" >&2
    exit 1
  fi

  fetch "$base/$file" "$TMP_DIR/$file"
  expected="$(awk -v f="$file" '$2 == f { print $1 }' "$TMP_DIR/SHASUMS256.txt")"
  actual="$(sha256_of "$TMP_DIR/$file")"
  if [ -z "$expected" ] || [ "$expected" != "$actual" ]; then
    echo "Checksum mismatch for $file: download aborted" >&2
    exit 1
  fi

  rm -rf "$LOCAL_NODE_DIR"
  mkdir -p "$LOCAL_NODE_DIR"
  tar -xzf "$TMP_DIR/$file" -C "$LOCAL_NODE_DIR" --strip-components=1
  cleanup   # the final `exec` below skips the EXIT trap, so clean up explicitly
}

# 1. Pick a Node.js: the system one if recent enough, otherwise the portable copy.
if [ "$(node_major)" -ge "$MIN_MAJOR" ]; then
  echo "Using system Node.js $(node -v)"
else
  if [ ! -x "$LOCAL_NODE_DIR/bin/node" ]; then
    echo "Node.js $MIN_MAJOR+ not found: downloading a portable copy into ./.node ..."
    download_node
  fi
  export PATH="$LOCAL_NODE_DIR/bin:$PATH"
  echo "Using portable Node.js $(node -v)"
fi

# 2. Install the dependencies the first time. When the frontend is already built (public/) only what the server
#    needs is installed; otherwise everything, because building the frontend needs Vite.
if [ ! -d node_modules/express ]; then
  echo "Installing dependencies ..."
  if [ -f public/index.html ]; then
    npm install --omit=dev --no-audit --no-fund
  else
    npm install --no-audit --no-fund
  fi
fi

# 3. Build the frontend if it is not built yet.
if [ ! -f public/index.html ]; then
  echo "Building the frontend ..."
  npm run build
fi

# 4. Open the browser shortly after the server starts (best effort), then run the server.
(
  sleep 2
  if command -v xdg-open >/dev/null 2>&1; then xdg-open "$URL"
  elif command -v open >/dev/null 2>&1; then open "$URL"
  fi
) >/dev/null 2>&1 &

exec node server.js
