#!/bin/bash

echo "============================================"
echo "Starting Smart Office Server"
echo "============================================"
echo ""

# Check if node_modules exists
if [ ! -d "node_modules" ]; then
    echo "Installing dependencies..."
    npm install
    echo ""
fi

# Check if client is built
if [ ! -d "client/build" ]; then
    echo "Building client application..."
    cd client
    if [ ! -d "node_modules" ]; then
        npm install
    fi
    npm run build
    cd ..
    echo ""
fi

echo "Starting server..."
echo ""
node server.js
