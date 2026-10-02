import subprocess
import os

svg_content = """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
  <defs>
    <!-- Background Radial Gradient -->
    <radialGradient id="bgGlow" cx="50%" cy="40%" r="65%">
      <stop offset="0%" stop-color="#1c1d29"/>
      <stop offset="60%" stop-color="#0e0f14"/>
      <stop offset="100%" stop-color="#07070a"/>
    </radialGradient>

    <!-- Outer Border Gradient -->
    <linearGradient id="borderGrad" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#4a4c62"/>
      <stop offset="50%" stop-color="#21222c"/>
      <stop offset="100%" stop-color="#14151b"/>
    </linearGradient>

    <!-- Core Ambient Glow -->
    <filter id="coreGlow" x="-30%" y="-30%" width="160%" height="160%">
      <feGaussianBlur stdDeviation="18" result="blur"/>
      <feComposite in="SourceGraphic" in2="blur" operator="over"/>
    </filter>

    <!-- Platinum Glyph Gradient 1 -->
    <linearGradient id="platGrad1" x1="20%" y1="0%" x2="80%" y2="100%">
      <stop offset="0%" stop-color="#ffffff"/>
      <stop offset="45%" stop-color="#cfd2e3"/>
      <stop offset="100%" stop-color="#80849c"/>
    </linearGradient>

    <!-- Platinum Glyph Gradient 2 (Darker Facet) -->
    <linearGradient id="platGrad2" x1="0%" y1="0%" x2="100%" y2="80%">
      <stop offset="0%" stop-color="#a4a8be"/>
      <stop offset="100%" stop-color="#555870"/>
    </linearGradient>

    <!-- Subtle Cyan/Violet Accent Flare -->
    <linearGradient id="accentFlare" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#818cf8" stop-opacity="0.4"/>
      <stop offset="100%" stop-color="#38bdf8" stop-opacity="0.1"/>
    </linearGradient>

    <!-- Drop Shadow for Glyph -->
    <filter id="dropShadow" x="-20%" y="-20%" width="140%" height="140%">
      <feDropShadow dx="0" dy="16" stdDeviation="20" flood-color="#000000" flood-opacity="0.75"/>
    </filter>
  </defs>

  <!-- Squircle Base Frame -->
  <rect x="20" y="20" width="472" height="472" rx="108" fill="url(#bgGlow)"/>
  <rect x="20" y="20" width="472" height="472" rx="108" fill="none" stroke="url(#borderGrad)" stroke-width="3"/>
  <rect x="24" y="24" width="464" height="464" rx="104" fill="none" stroke="#ffffff" stroke-opacity="0.05" stroke-width="1.5"/>

  <!-- Subtle Ambient Glow in Center -->
  <circle cx="256" cy="256" r="140" fill="url(#accentFlare)" filter="url(#coreGlow)"/>

  <!-- Premium Minimalist Geometric Emblem (Faceted Monolith / Stylized Diamond Delta) -->
  <g filter="url(#dropShadow)">
    <!-- Left Facet -->
    <path d="M 256 128 L 160 296 L 256 384 L 256 128 Z" fill="url(#platGrad2)"/>
    
    <!-- Right Facet -->
    <path d="M 256 128 L 352 296 L 256 384 L 256 128 Z" fill="url(#platGrad1)"/>
    
    <!-- Top Central Highlight Ridge -->
    <line x1="256" y1="128" x2="256" y2="384" stroke="#ffffff" stroke-width="2.5" stroke-linecap="round" opacity="0.9"/>
    
    <!-- Internal Floating Diamond Accent -->
    <polygon points="256,220 286,270 256,320 226,270" fill="#0d0e14" opacity="0.85"/>
    <polygon points="256,220 286,270 256,320 226,270" fill="none" stroke="url(#platGrad1)" stroke-width="2"/>
    
    <!-- Core Spark -->
    <circle cx="256" cy="270" r="4.5" fill="#ffffff" filter="url(#coreGlow)"/>
  </g>
</svg>"""

with open("/home/noir/.gemini/antigravity/scratch/reverie_ui/icon.svg", "w", encoding="utf-8") as f:
    f.write(svg_content)

# Render to 512x512 PNG using Chrome headless
html_for_render = f"""<!DOCTYPE html>
<html>
<head>
  <style>
    * {{ margin: 0; padding: 0; }}
    body {{ background: transparent; width: 512px; height: 512px; overflow: hidden; }}
  </style>
</head>
<body>
  {svg_content}
</body>
</html>"""

with open("/home/noir/.gemini/antigravity/scratch/reverie_ui/render_icon.html", "w", encoding="utf-8") as f:
    f.write(html_for_render)

subprocess.run([
    "google-chrome", "--headless", "--disable-gpu", "--window-size=512,512",
    "--default-background-color=00000000",
    "--screenshot=/home/noir/.gemini/antigravity/scratch/reverie_ui/icon-512.png",
    "/home/noir/.gemini/antigravity/scratch/reverie_ui/render_icon.html"
])

# Create 192x192 with PIL
from PIL import Image
img512 = Image.open("/home/noir/.gemini/antigravity/scratch/reverie_ui/icon-512.png")
img192 = img512.resize((192, 192), Image.Resampling.LANCZOS)
img192.save("/home/noir/.gemini/antigravity/scratch/reverie_ui/icon-192.png")

print("Generated icon.svg, icon-512.png, and icon-192.png successfully.")
