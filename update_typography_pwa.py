with open("/home/noir/.gemini/antigravity/scratch/reverie_ui/index.html", "r", encoding="utf-8") as f:
    content = f.read()

# 1. Add PWA tags in <head>
pwa_tags = """  <link rel="manifest" href="manifest.json">
  <link rel="icon" type="image/svg+xml" href="icon.svg">
  <link rel="icon" type="image/png" sizes="512x512" href="icon-512.png">
  <link rel="apple-touch-icon" href="icon-192.png">
  <meta name="theme-color" content="#0a0a0d">
  <meta name="mobile-web-app-capable" content="yes">
  <meta name="apple-mobile-web-app-capable" content="yes">
  <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">"""

content = content.replace('<title>Studio</title>', '<title>Studio</title>\n' + pwa_tags)

# 2. Add Inter @font-face declarations
font_face_css = """
    /* Embedded Inter Font (Crisp, High X-Height, Optimal Proportions) */
    @font-face {
      font-family: 'Inter';
      font-style: normal;
      font-weight: 400;
      font-display: swap;
      src: url('fonts/inter-400.woff2') format('woff2');
    }
    @font-face {
      font-family: 'Inter';
      font-style: normal;
      font-weight: 500;
      font-display: swap;
      src: url('fonts/inter-500.woff2') format('woff2');
    }
    @font-face {
      font-family: 'Inter';
      font-style: normal;
      font-weight: 600;
      font-display: swap;
      src: url('fonts/inter-600.woff2') format('woff2');
    }
"""

content = content.replace("  <style>", "  <style>" + font_face_css)

# 3. Update body font-family & text-rendering
old_body = """    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Inter", "Helvetica Neue", sans-serif;
      background-color: var(--bg-root);
      color: var(--text-main);
      display: flex;
      height: 100vh;
      overflow: hidden;
      -webkit-font-smoothing: antialiased;
    }"""

new_body = """    body {
      font-family: 'Inter', -apple-system, BlinkMacSystemFont, system-ui, sans-serif;
      background-color: var(--bg-root);
      color: var(--text-main);
      display: flex;
      height: 100vh;
      overflow: hidden;
      -webkit-font-smoothing: antialiased;
      -moz-osx-font-smoothing: grayscale;
      text-rendering: optimizeLegibility;
    }"""

content = content.replace(old_body, new_body)

# 4. Refine message-content typography to eliminate the flattened/compressed appearance
old_msg_css = """    .message-content {
      font-size: 15px;
      line-height: 1.7;
      color: var(--text-main);
      overflow-wrap: break-word;
    }

    .message-user .message-content {
      color: #f0f0f5;
      background: #131319;
      border: 1px solid var(--border-subtle);
      padding: 14px 18px;
      border-radius: 10px;
      white-space: pre-wrap;
    }

    .message-model .message-content {
      padding: 2px 0;
    }

    /* Standard Markdown Elements */
    .message-model .message-content p {
      margin-bottom: 14px;
    }"""

new_msg_css = """    .message-content {
      font-size: 15.5px;
      line-height: 1.72;
      letter-spacing: -0.012em;
      color: #dedee8;
      overflow-wrap: break-word;
      font-feature-settings: "cv02", "cv03", "cv04", "cv11";
    }

    .message-user .message-content {
      color: #f0f0f5;
      background: #131319;
      border: 1px solid var(--border-subtle);
      padding: 14px 18px;
      border-radius: 10px;
      white-space: pre-wrap;
      line-height: 1.6;
    }

    .message-model .message-content {
      padding: 2px 0;
    }

    .message-model .message-content p {
      margin-bottom: 16px;
      color: #ededf5;
    }

    .message-model .message-content strong,
    .message-model .message-content b {
      color: #ffffff;
      font-weight: 600;
      letter-spacing: -0.01em;
    }

    .message-model .message-content li {
      margin-bottom: 6px;
      line-height: 1.68;
    }"""

content = content.replace(old_msg_css, new_msg_css)

# 5. Add Service Worker registration script
sw_registration = """
    // Register Service Worker for PWA
    if ('serviceWorker' in navigator) {
      window.addEventListener('load', () => {
        navigator.serviceWorker.register('./sw.js').catch(err => {
          console.warn('SW registration failed:', err);
        });
      });
    }
"""

content = content.replace('window.addEventListener("DOMContentLoaded", () => { init(); updateMetricsSidebar(); });', 
                          sw_registration + '\n    window.addEventListener("DOMContentLoaded", () => { init(); updateMetricsSidebar(); });')

with open("/home/noir/.gemini/antigravity/scratch/reverie_ui/index.html", "w", encoding="utf-8") as f:
    f.write(content)

print("Updated typography with Inter and registered PWA service worker.")
