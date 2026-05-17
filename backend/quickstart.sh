#!/bin/bash
# QUICK START SCRIPT - YouTube Video Downloader Full Stack

echo "🚀 YouTube Video Downloader - Full Stack Setup"
echo "=============================================="
echo ""

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Check prerequisites
check_prerequisites() {
    echo "${YELLOW}📋 Checking prerequisites...${NC}"
    
    # Check Node.js
    if ! command -v node &> /dev/null; then
        echo "${RED}❌ Node.js not found. Please install Node.js 16+${NC}"
        exit 1
    fi
    echo "${GREEN}✓ Node.js $(node --version)${NC}"
    
    # Check Redis
    if ! command -v redis-server &> /dev/null; then
        echo "${RED}❌ Redis not found. Install: brew install redis${NC}"
        exit 1
    fi
    echo "${GREEN}✓ Redis installed${NC}"
    
    # Check yt-dlp
    if ! command -v yt-dlp &> /dev/null; then
        echo "${RED}❌ yt-dlp not found. Install: pip install yt-dlp${NC}"
        exit 1
    fi
    echo "${GREEN}✓ yt-dlp $(yt-dlp --version | head -1)${NC}"
    
    # Check FFmpeg
    if ! command -v ffmpeg &> /dev/null; then
        echo "${RED}❌ FFmpeg not found. Install: brew install ffmpeg${NC}"
        exit 1
    fi
    echo "${GREEN}✓ FFmpeg installed${NC}"
    
    echo ""
}

# Setup backend
setup_backend() {
    echo "${YELLOW}📦 Setting up backend...${NC}"
    
    cd backend
    
    # Install dependencies
    if [ ! -d "node_modules" ]; then
        echo "Installing backend dependencies..."
        npm install
    else
        echo "${GREEN}✓ Dependencies already installed${NC}"
    fi
    
    # Setup .env
    if [ ! -f ".env" ]; then
        echo "${YELLOW}⚠️  Creating .env file...${NC}"
        cp .env.example .env
        echo "${YELLOW}📝 IMPORTANT: Edit backend/.env with your Firebase credentials${NC}"
        echo "   Required fields:"
        echo "   - FIREBASE_PROJECT_ID"
        echo "   - FIREBASE_CLIENT_EMAIL"
        echo "   - FIREBASE_PRIVATE_KEY"
        echo "   - JWT_SECRET"
        exit 1
    fi
    echo "${GREEN}✓ .env configured${NC}"
    
    # Build TypeScript
    npm run build
    
    cd ..
    echo ""
}

# Setup frontend
setup_frontend() {
    echo "${YELLOW}📱 Setting up frontend...${NC}"
    
    cd client
    
    # Install dependencies
    if [ ! -d "node_modules" ]; then
        echo "Installing frontend dependencies..."
        npm install
    else
        echo "${GREEN}✓ Dependencies already installed${NC}"
    fi
    
    echo "${GREEN}✓ Frontend ready${NC}"
    
    cd ..
    echo ""
}

# Run everything
run_all() {
    echo "${YELLOW}🚀 Starting all services...${NC}"
    echo ""
    
    # Create a named tmux session or tell user to use multiple terminals
    echo "${YELLOW}You'll need 3 terminals:${NC}"
    echo ""
    echo "Terminal 1 - Redis (required for backend)"
    echo "  ${GREEN}redis-server${NC}"
    echo ""
    echo "Terminal 2 - Backend API + Worker"
    echo "  ${GREEN}cd backend && npm run dev${NC}"
    echo ""
    echo "Terminal 3 - Frontend"
    echo "  ${GREEN}cd client && npm start${NC}"
    echo ""
    echo "${YELLOW}Then:${NC}"
    echo "  - For web: press 'w'"
    echo "  - For Android: press 'a'"
    echo "  - For iOS: press 'i'"
    echo ""
    echo "${GREEN}In browser, sign in with Google and test a download!${NC}"
}

# Main execution
main() {
    # Optional: skip prerequisites check
    if [ "$1" != "--skip-check" ]; then
        check_prerequisites
    fi
    
    setup_backend
    setup_frontend
    run_all
}

# Help function
show_help() {
    cat << EOF
YouTube Video Downloader - Quick Start

Usage:
    bash quickstart.sh                  # Full setup with checks
    bash quickstart.sh --skip-check     # Setup without prerequisite checks
    bash quickstart.sh --dev-redis      # Start Redis in background for development
    bash quickstart.sh --help           # Show this help

Prerequisites:
    - Node.js 16+
    - Redis
    - yt-dlp (pip install yt-dlp)
    - FFmpeg (brew install ffmpeg)
    - Firebase credentials

After setup, start three terminals:
    Terminal 1: redis-server
    Terminal 2: cd backend && npm run dev
    Terminal 3: cd client && npm start

For Docker setup:
    cd backend && docker-compose up -d

EOF
}

# Parse arguments
case "${1:-}" in
    --help|-h)
        show_help
        ;;
    --dev-redis)
        redis-server --daemonize yes
        echo "${GREEN}✓ Redis started in background${NC}"
        main --skip-check
        ;;
    *)
        main "$@"
        ;;
esac
