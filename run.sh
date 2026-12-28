#!/usr/bin/env bash
# Starts the whole stack: Postgres (docker compose) -> backend -> frontend. Ctrl+C stops the app.

set -u
cd "$(dirname "${BASH_SOURCE[0]}")" || exit 1

APP_URL=http://localhost:4200
READY_TIMEOUT_SECONDS=600
pids=()

fail() {
  echo "ERROR: $*" >&2
  exit 1
}

port_in_use() {
  (exec 3<>"/dev/tcp/127.0.0.1/$1") 2>/dev/null || (exec 3<>"/dev/tcp/::1/$1") 2>/dev/null
}

assert_port_free() {
  if port_in_use "$1"; then
    fail "Port $1 is already in use. Stop the process that holds it and run the script again (see RUN.md, Troubleshooting)."
  fi
}

# Each app runs in its own process group (set -m), so signalling the group reaches all its descendants.
cleanup() {
  trap '' INT TERM HUP
  trap - EXIT
  [ "${#pids[@]}" -eq 0 ] && return
  echo "==> Stopping the backend and frontend..."
  for pid in "${pids[@]}"; do kill -TERM -- "-$pid" 2>/dev/null; done
  for _ in $(seq 1 20); do
    alive=0
    for pid in "${pids[@]}"; do kill -0 -- "-$pid" 2>/dev/null && alive=1; done
    [ "$alive" -eq 0 ] && break
    sleep 0.5
  done
  for pid in "${pids[@]}"; do kill -KILL -- "-$pid" 2>/dev/null; done
  echo "==> Stopped."
}

start_app() {
  local dir=$1
  shift
  set -m
  (cd "$dir" && exec "$@") </dev/null &
  app_pid=$!
  set +m
  pids+=("$app_pid")
}

wait_until() {
  local check=$1 pid=$2 name=$3
  local deadline=$((SECONDS + READY_TIMEOUT_SECONDS))
  until "$check"; do
    kill -0 "$pid" 2>/dev/null || fail "The $name stopped during startup. See its output above."
    [ "$SECONDS" -lt "$deadline" ] || fail "The $name did not respond within $READY_TIMEOUT_SECONDS seconds."
    sleep 1
  done
}

# Actuator answers 503 when the status is not UP, which curl -f treats as a failure.
backend_up() {
  curl -fsS -m 3 -o /dev/null http://localhost:8080/actuator/health 2>/dev/null
}

proxied_ping_ok() {
  curl -fsS -m 3 "$APP_URL/api/ping" 2>/dev/null | grep -q '"status":"ok"'
}

for tool in docker node npm curl; do
  command -v "$tool" >/dev/null || fail "'$tool' was not found on PATH."
done
[ -n "${JAVA_HOME:-}" ] || command -v java >/dev/null || fail "No JDK found: set JAVA_HOME or put 'java' on PATH."
docker info >/dev/null 2>&1 || fail "The Docker daemon is not reachable. Start Docker and try again."

assert_port_free 8080
assert_port_free 4200

if [ -n "$(docker compose ps --quiet --status running db)" ]; then
  echo "==> Postgres is already running; leaving it as it is."
  docker compose up -d --wait --no-recreate || fail "Postgres did not become healthy (docker compose up failed)."
else
  assert_port_free 5432
  echo "==> Starting Postgres..."
  docker compose up -d --wait || fail "Postgres did not become healthy (docker compose up failed)."
fi

if [ ! -d frontend/node_modules ]; then
  echo "==> Installing frontend dependencies (npm install)..."
  (cd frontend && npm install) || fail "npm install failed."
fi

trap cleanup EXIT
trap 'exit 130' INT
trap 'exit 143' TERM HUP

echo "==> Starting the backend..."
start_app backend ./mvnw spring-boot:run
backend_pid=$app_pid
wait_until backend_up "$backend_pid" backend

echo "==> Starting the frontend..."
start_app frontend npm start
frontend_pid=$app_pid
wait_until proxied_ping_ok "$frontend_pid" frontend

echo
echo "==> READY: $APP_URL"
echo "    Press Ctrl+C to stop the backend and frontend. Postgres stays up (docker compose down)."
echo

while kill -0 "$backend_pid" 2>/dev/null && kill -0 "$frontend_pid" 2>/dev/null; do
  sleep 2
done
fail "The backend or the frontend stopped unexpectedly. See its output above."
