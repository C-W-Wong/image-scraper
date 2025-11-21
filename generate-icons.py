#!/usr/bin/env python3
"""
Simple script to generate placeholder icons for the Chrome extension
Requires PIL/Pillow: pip install Pillow
"""

try:
    from PIL import Image, ImageDraw, ImageFont
except ImportError:
    print("Error: Pillow is not installed.")
    print("Please install it with: pip install Pillow")
    exit(1)

def create_icon(size, output_path):
    """Create a simple icon with a camera/image symbol"""
    # Create image with gradient background
    img = Image.new('RGB', (size, size), color='white')
    draw = ImageDraw.Draw(img)

    # Draw gradient-like background
    for i in range(size):
        color_value = int(102 + (118 - 102) * (i / size))  # Gradient from #667eea to #764ba2
        draw.line([(0, i), (size, i)], fill=(color_value, 126, 234))

    # Draw a simple camera/image icon
    padding = size // 4

    # Draw camera body (rectangle)
    camera_rect = [
        padding,
        padding + size // 8,
        size - padding,
        size - padding
    ]
    draw.rounded_rectangle(camera_rect, radius=size//10, fill='white', outline='white', width=2)

    # Draw lens (circle)
    lens_size = size // 3
    lens_center = size // 2
    lens_rect = [
        lens_center - lens_size // 2,
        lens_center - lens_size // 2 + size // 16,
        lens_center + lens_size // 2,
        lens_center + lens_size // 2 + size // 16
    ]
    draw.ellipse(lens_rect, fill=(102, 126, 234), outline='white', width=2)

    # Draw viewfinder (small rectangle on top)
    viewfinder_rect = [
        size // 2 - size // 12,
        padding,
        size // 2 + size // 12,
        padding + size // 12
    ]
    draw.rectangle(viewfinder_rect, fill='white')

    # Save the image
    img.save(output_path, 'PNG')
    print(f"Created icon: {output_path} ({size}x{size})")

# Generate icons in different sizes
sizes = {
    'icon16.png': 16,
    'icon48.png': 48,
    'icon128.png': 128
}

import os
icons_dir = os.path.join(os.path.dirname(__file__), 'icons')

for filename, size in sizes.items():
    output_path = os.path.join(icons_dir, filename)
    create_icon(size, output_path)

print("\nAll icons generated successfully!")
print("You can now load the extension in Chrome.")
