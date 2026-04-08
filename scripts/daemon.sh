#!/bin/bash
#
# Web Flow Sequencer デーモン管理スクリプト
# 使用方法: ./scripts/daemon.sh [start|stop|restart|status|logs]
#

set -e

# 設定
PROJECT_DIR="$(cd "$(dirname "$0")/.." && pwd)"

# .envがあれば読み込む
if [ -f "$PROJECT_DIR/.env" ]; then
    set -a
    source "$PROJECT_DIR/.env"
    set +a
fi

LOG_DIR="$PROJECT_DIR/logs"
PID_DIR="$PROJECT_DIR/.pid"
FRONTEND_PID_FILE="$PID_DIR/frontend.pid"
BACKEND_PID_FILE="$PID_DIR/backend.pid"

# 色定義
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# 環境設定（デフォルト値）
FRONTEND_PORT="${FRONTEND_PORT:-4000}"
BACKEND_PORT="${BACKEND_PORT:-4001}"
HOST="${HOST:-0.0.0.0}"
PUBLIC_HOST="${PUBLIC_HOST:-localhost}"
FRONTEND_URL="${FRONTEND_URL:-http://localhost:$FRONTEND_PORT}"

# npmのパスを取得
NPM_PATH=$(which npm 2>/dev/null || echo "/usr/local/bin/npm")

log_info() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

log_success() {
    echo -e "${GREEN}[OK]${NC} $1"
}

log_warn() {
    echo -e "${YELLOW}[WARN]${NC} $1"
}

log_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# ディレクトリ作成
ensure_dirs() {
    mkdir -p "$LOG_DIR"
    mkdir -p "$PID_DIR"
}

# プロセスが実行中か確認
is_running() {
    local pid_file="$1"
    if [ -f "$pid_file" ]; then
        local pid=$(cat "$pid_file")
        if ps -p "$pid" > /dev/null 2>&1; then
            return 0
        fi
    fi
    return 1
}

# ポートがリッスン中か確認
is_port_in_use() {
    local port="$1"
    lsof -i ":$port" -sTCP:LISTEN > /dev/null 2>&1
}

# PIDファイルからPIDを取得
get_pid() {
    local pid_file="$1"
    if [ -f "$pid_file" ]; then
        cat "$pid_file"
    else
        echo ""
    fi
}

# 依存パッケージ確認
check_dependencies() {
    if [ ! -d "$PROJECT_DIR/node_modules" ]; then
        log_warn "依存パッケージがインストールされていません。インストールを実行します..."
        (cd "$PROJECT_DIR" && "$NPM_PATH" install)
        log_success "依存パッケージインストール完了"
    fi
}

# フロントエンドビルド確認
check_frontend_build() {
    if [ ! -d "$PROJECT_DIR/frontend/.next" ]; then
        log_warn "フロントエンドがビルドされていません。ビルドを実行します..."
        (cd "$PROJECT_DIR" && "$NPM_PATH" run build --workspace=frontend)
        log_success "フロントエンドビルド完了"
    fi
}

# バックエンド起動
start_backend() {
    if is_running "$BACKEND_PID_FILE"; then
        log_warn "バックエンドは既に起動しています (PID: $(get_pid "$BACKEND_PID_FILE"))"
        return 0
    fi

    if is_port_in_use "$BACKEND_PORT"; then
        log_error "ポート $BACKEND_PORT は既に使用されています"
        return 1
    fi

    cd "$PROJECT_DIR"
    PORT="$BACKEND_PORT" HOST="$HOST" PUBLIC_HOST="$PUBLIC_HOST" FRONTEND_URL="$FRONTEND_URL" \
        nohup "$NPM_PATH" run dev:backend \
        >> "$LOG_DIR/backend.log" 2>> "$LOG_DIR/backend.error.log" &
    local pid=$!
    echo "$pid" > "$BACKEND_PID_FILE"

    # 起動確認
    sleep 2
    if is_running "$BACKEND_PID_FILE"; then
        log_success "バックエンド起動 (PID: $pid, port: $BACKEND_PORT)"
        return 0
    else
        log_error "バックエンド起動失敗"
        rm -f "$BACKEND_PID_FILE"
        return 1
    fi
}

# フロントエンド起動
start_frontend() {
    if is_running "$FRONTEND_PID_FILE"; then
        log_warn "フロントエンドは既に起動しています (PID: $(get_pid "$FRONTEND_PID_FILE"))"
        return 0
    fi

    if is_port_in_use "$FRONTEND_PORT"; then
        log_error "ポート $FRONTEND_PORT は既に使用されています"
        return 1
    fi

    cd "$PROJECT_DIR"
    nohup "$NPM_PATH" run dev:frontend \
        >> "$LOG_DIR/frontend.log" 2>> "$LOG_DIR/frontend.error.log" &
    local pid=$!
    echo "$pid" > "$FRONTEND_PID_FILE"

    # 起動確認
    sleep 3
    if is_running "$FRONTEND_PID_FILE"; then
        log_success "フロントエンド起動 (PID: $pid, port: $FRONTEND_PORT)"
        return 0
    else
        log_error "フロントエンド起動失敗"
        rm -f "$FRONTEND_PID_FILE"
        return 1
    fi
}

# バックエンド停止
stop_backend() {
    if is_running "$BACKEND_PID_FILE"; then
        local pid=$(get_pid "$BACKEND_PID_FILE")
        kill "$pid" 2>/dev/null || true

        # 子プロセスも停止
        pkill -P "$pid" 2>/dev/null || true

        # 終了を待機
        local count=0
        while is_running "$BACKEND_PID_FILE" && [ $count -lt 10 ]; do
            sleep 0.5
            count=$((count + 1))
        done

        if is_running "$BACKEND_PID_FILE"; then
            kill -9 "$pid" 2>/dev/null || true
            pkill -9 -P "$pid" 2>/dev/null || true
        fi

        rm -f "$BACKEND_PID_FILE"
        log_success "バックエンド停止"
    else
        log_warn "バックエンドは起動していません"
    fi
}

# フロントエンド停止
stop_frontend() {
    if is_running "$FRONTEND_PID_FILE"; then
        local pid=$(get_pid "$FRONTEND_PID_FILE")
        kill "$pid" 2>/dev/null || true

        # 子プロセスも停止
        pkill -P "$pid" 2>/dev/null || true

        # 終了を待機
        local count=0
        while is_running "$FRONTEND_PID_FILE" && [ $count -lt 10 ]; do
            sleep 0.5
            count=$((count + 1))
        done

        if is_running "$FRONTEND_PID_FILE"; then
            kill -9 "$pid" 2>/dev/null || true
            pkill -9 -P "$pid" 2>/dev/null || true
        fi

        rm -f "$FRONTEND_PID_FILE"
        log_success "フロントエンド停止"
    else
        log_warn "フロントエンドは起動していません"
    fi
}

# 起動
cmd_start() {
    local target="${1:-all}"

    case "$target" in
        backend)
            log_info "バックエンドを起動しています..."
            ensure_dirs
            check_dependencies
            start_backend
            ;;
        frontend)
            log_info "フロントエンドを起動しています..."
            ensure_dirs
            check_dependencies
            start_frontend
            ;;
        all|*)
            log_info "Web Flow Sequencer デーモンを起動しています..."
            ensure_dirs
            check_dependencies
            start_backend
            start_frontend
            echo ""
            log_success "デーモン起動完了"
            echo "  Frontend: http://$PUBLIC_HOST:$FRONTEND_PORT"
            echo "  Backend:  http://$PUBLIC_HOST:$BACKEND_PORT"
            ;;
    esac
}

# 停止
cmd_stop() {
    local target="${1:-all}"

    case "$target" in
        backend)
            log_info "バックエンドを停止しています..."
            stop_backend
            ;;
        frontend)
            log_info "フロントエンドを停止しています..."
            stop_frontend
            ;;
        all|*)
            log_info "Web Flow Sequencer デーモンを停止しています..."
            stop_frontend
            stop_backend
            log_success "デーモン停止完了"
            ;;
    esac
}

# 再起動
cmd_restart() {
    local target="${1:-all}"

    case "$target" in
        backend)
            log_info "バックエンドを再起動しています..."
            stop_backend
            sleep 1
            start_backend
            ;;
        frontend)
            log_info "フロントエンドを再起動しています..."
            stop_frontend
            sleep 1
            start_frontend
            ;;
        all|*)
            cmd_stop
            sleep 1
            cmd_start
            ;;
    esac
}

# ステータス確認
cmd_status() {
    echo "=== Web Flow Sequencer デーモンステータス ==="
    echo ""

    # Frontend
    echo -n "Frontend: "
    if is_running "$FRONTEND_PID_FILE"; then
        local pid=$(get_pid "$FRONTEND_PID_FILE")
        echo -e "${GREEN}running${NC} (PID: $pid) - http://$PUBLIC_HOST:$FRONTEND_PORT"
    else
        echo -e "${RED}stopped${NC}"
    fi

    # Backend
    echo -n "Backend:  "
    if is_running "$BACKEND_PID_FILE"; then
        local pid=$(get_pid "$BACKEND_PID_FILE")
        echo -e "${GREEN}running${NC} (PID: $pid) - http://$PUBLIC_HOST:$BACKEND_PORT"
    else
        echo -e "${RED}stopped${NC}"
    fi

    echo ""
}

# ログ表示
cmd_logs() {
    local target="${1:-all}"

    case "$target" in
        backend)
            echo "=== Backend Logs ==="
            tail -f "$LOG_DIR/backend.log" "$LOG_DIR/backend.error.log" 2>/dev/null || echo "ログファイルがありません"
            ;;
        frontend)
            echo "=== Frontend Logs ==="
            tail -f "$LOG_DIR/frontend.log" "$LOG_DIR/frontend.error.log" 2>/dev/null || echo "ログファイルがありません"
            ;;
        all|*)
            echo "=== All Logs (Ctrl+C to exit) ==="
            tail -f "$LOG_DIR"/*.log 2>/dev/null || echo "ログファイルがありません"
            ;;
    esac
}

# ヘルプ表示
cmd_help() {
    cat << EOF
Web Flow Sequencer デーモン管理スクリプト

使用方法:
  $0 <command> [target]

コマンド:
  start [target]    デーモンを起動 (target: frontend, backend, all)
  stop [target]     デーモンを停止 (target: frontend, backend, all)
  restart [target]  デーモンを再起動 (target: frontend, backend, all)
  status            デーモンのステータスを表示
  logs [target]     ログを表示 (target: frontend, backend, all)
  help              このヘルプを表示

環境変数:
  FRONTEND_PORT   フロントエンドのポート (デフォルト: 4000)
  BACKEND_PORT    バックエンドのポート (デフォルト: 4001)

例:
  $0 start              # 全て起動
  $0 start backend      # バックエンドのみ起動
  $0 restart frontend   # フロントエンドのみ再起動
  $0 status             # ステータス確認
  $0 logs backend       # バックエンドログのみ表示

EOF
}

# メイン処理
case "${1:-help}" in
    start)
        cmd_start "$2"
        ;;
    stop)
        cmd_stop "$2"
        ;;
    restart)
        cmd_restart "$2"
        ;;
    status)
        cmd_status
        ;;
    logs)
        cmd_logs "$2"
        ;;
    help|--help|-h)
        cmd_help
        ;;
    *)
        log_error "不明なコマンド: $1"
        echo "使用方法: $0 [start|stop|restart|status|logs|help] [frontend|backend|all]"
        exit 1
        ;;
esac
