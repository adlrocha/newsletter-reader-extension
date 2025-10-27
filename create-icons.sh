#!/bin/bash
# Script to create placeholder icons for the extension
# Requires ImageMagick (install with: sudo apt install imagemagick)

# Create icons directory if it doesn't exist
mkdir -p icons

# Check if ImageMagick is installed
if ! command -v convert &> /dev/null; then
    echo "ImageMagick is not installed. Install it with:"
    echo "  Ubuntu/Debian: sudo apt install imagemagick"
    echo "  macOS: brew install imagemagick"
    echo ""
    echo "Alternatively, create icons manually:"
    echo "  - Create 16x16, 48x48, and 128x128 PNG images"
    echo "  - Save them as icons/icon16.png, icons/icon48.png, icons/icon128.png"
    echo "  - Use any simple design (e.g., a colorful square with text)"
    exit 1
fi

# Create simple gradient icons with text
for size in 16 48 128; do
    convert -size ${size}x${size} \
        -define gradient:angle=135 \
        gradient:'#667eea'-'#764ba2' \
        -gravity center \
        -pointsize $((size / 3)) \
        -fill white \
        -annotate +0+0 "NR" \
        icons/icon${size}.png

    echo "Created icons/icon${size}.png"
done

echo "Icons created successfully!"
