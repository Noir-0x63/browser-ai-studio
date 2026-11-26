with open("/home/noir/.gemini/antigravity/scratch/reverie_ui/index.html", "r", encoding="utf-8") as f:
    content = f.read()

# 1. Update :root variables
content = content.replace("--sidebar-width: 270px;", "--sidebar-width: 270px;\n      --info-sidebar-width: 290px;")

# 2. Update #sidebar styles
old_sidebar_css = """    /* === SIDEBAR === */
    #sidebar {
      width: var(--sidebar-width);
      background-color: var(--bg-sidebar);
      border-right: 1px solid var(--border-subtle);
      display: flex;
      flex-direction: column;
      flex-shrink: 0;
      transition: margin-left 0.2s cubic-bezier(0.16, 1, 0.3, 1);
      z-index: 20;
      user-select: none;
    }

    #sidebar.collapsed {
      margin-left: calc(-1 * var(--sidebar-width));
    }"""

new_sidebar_css = """    /* === SIDEBAR === */
    #sidebar {
      width: var(--sidebar-width);
      min-width: 200px;
      max-width: 550px;
      position: relative;
      background-color: var(--bg-sidebar);
      border-right: 1px solid var(--border-subtle);
      display: flex;
      flex-direction: column;
      flex-shrink: 0;
      transition: margin-left 0.28s cubic-bezier(0.16, 1, 0.3, 1), opacity 0.22s ease;
      z-index: 20;
      user-select: none;
      overflow: hidden;
    }

    #sidebar.resizing {
      transition: none !important;
    }

    #sidebar.collapsed {
      margin-left: calc(-1 * var(--sidebar-width));
      opacity: 0;
      pointer-events: none;
    }

    .sidebar-resizer {
      position: absolute;
      top: 0;
      right: 0;
      width: 4px;
      height: 100%;
      cursor: col-resize;
      z-index: 30;
      background: transparent;
      transition: background 0.15s ease;
    }

    .sidebar-resizer:hover,
    .sidebar-resizer.active {
      background: var(--border-active);
    }"""

content = content.replace(old_sidebar_css, new_sidebar_css)

# 3. Update #info-sidebar styles
old_info_css = """    /* === RIGHT SIDEBAR (METRICS & MODEL DETAILS) === */
    #info-sidebar {
      width: 290px;
      background-color: var(--bg-sidebar);
      border-left: 1px solid var(--border-subtle);
      display: flex;
      flex-direction: column;
      flex-shrink: 0;
      transition: margin-right 0.2s cubic-bezier(0.16, 1, 0.3, 1);
      z-index: 20;
      user-select: none;
      overflow-y: auto;
    }

    #info-sidebar.collapsed {
      margin-right: -290px;
      display: none;
    }"""

new_info_css = """    /* === RIGHT SIDEBAR (METRICS & MODEL DETAILS) === */
    #info-sidebar {
      width: var(--info-sidebar-width);
      min-width: 220px;
      max-width: 550px;
      position: relative;
      background-color: var(--bg-sidebar);
      border-left: 1px solid var(--border-subtle);
      display: flex;
      flex-direction: column;
      flex-shrink: 0;
      transition: margin-right 0.28s cubic-bezier(0.16, 1, 0.3, 1), opacity 0.22s ease;
      z-index: 20;
      user-select: none;
      overflow-y: auto;
      overflow-x: hidden;
    }

    #info-sidebar.resizing {
      transition: none !important;
    }

    #info-sidebar.collapsed {
      margin-right: calc(-1 * var(--info-sidebar-width));
      opacity: 0;
      pointer-events: none;
    }

    .info-resizer {
      position: absolute;
      top: 0;
      left: 0;
      width: 4px;
      height: 100%;
      cursor: col-resize;
      z-index: 30;
      background: transparent;
      transition: background 0.15s ease;
    }

    .info-resizer:hover,
    .info-resizer.active {
      background: var(--border-active);
    }"""

content = content.replace(old_info_css, new_info_css)

# 4. Add Resizer elements into HTML
content = content.replace('<aside id="sidebar">', '<aside id="sidebar">\n    <div class="sidebar-resizer" id="sidebar-resizer" title="Arrastra para ajustar el ancho"></div>')
content = content.replace('<aside id="info-sidebar">', '<aside id="info-sidebar">\n    <div class="info-resizer" id="info-resizer" title="Arrastra para ajustar el ancho"></div>')

# 5. Add JavaScript resizer handlers
resizer_js = """
    // Sidebar Resizers Implementation
    function initSidebarResizers() {
      // 1. Left Sidebar
      const leftSidebar = document.getElementById("sidebar");
      const leftResizer = document.getElementById("sidebar-resizer");

      const savedLeftWidth = localStorage.getItem("agy_sidebar_width");
      if (savedLeftWidth) {
        document.documentElement.style.setProperty("--sidebar-width", `${savedLeftWidth}px`);
      }

      leftResizer.addEventListener("mousedown", (e) => {
        e.preventDefault();
        const startX = e.clientX;
        const startWidth = leftSidebar.getBoundingClientRect().width;
        leftSidebar.classList.add("resizing");
        leftResizer.classList.add("active");
        document.body.style.cursor = "col-resize";
        document.body.style.userSelect = "none";

        function onMouseMove(e) {
          const delta = e.clientX - startX;
          const newWidth = Math.max(200, Math.min(550, startWidth + delta));
          document.documentElement.style.setProperty("--sidebar-width", `${newWidth}px`);
        }

        function onMouseUp() {
          leftSidebar.classList.remove("resizing");
          leftResizer.classList.remove("active");
          document.body.style.cursor = "";
          document.body.style.userSelect = "";
          const finalWidth = leftSidebar.getBoundingClientRect().width;
          localStorage.setItem("agy_sidebar_width", finalWidth);
          window.removeEventListener("mousemove", onMouseMove);
          window.removeEventListener("mouseup", onMouseUp);
        }

        window.addEventListener("mousemove", onMouseMove);
        window.addEventListener("mouseup", onMouseUp);
      });

      // 2. Right Info Sidebar
      const rightSidebar = document.getElementById("info-sidebar");
      const rightResizer = document.getElementById("info-resizer");

      const savedRightWidth = localStorage.getItem("agy_info_sidebar_width");
      if (savedRightWidth) {
        document.documentElement.style.setProperty("--info-sidebar-width", `${savedRightWidth}px`);
      }

      rightResizer.addEventListener("mousedown", (e) => {
        e.preventDefault();
        const startX = e.clientX;
        const startWidth = rightSidebar.getBoundingClientRect().width;
        rightSidebar.classList.add("resizing");
        rightResizer.classList.add("active");
        document.body.style.cursor = "col-resize";
        document.body.style.userSelect = "none";

        function onMouseMove(e) {
          const delta = startX - e.clientX; // dragging left increases right sidebar width
          const newWidth = Math.max(220, Math.min(550, startWidth + delta));
          document.documentElement.style.setProperty("--info-sidebar-width", `${newWidth}px`);
        }

        function onMouseUp() {
          rightSidebar.classList.remove("resizing");
          rightResizer.classList.remove("active");
          document.body.style.cursor = "";
          document.body.style.userSelect = "";
          const finalWidth = rightSidebar.getBoundingClientRect().width;
          localStorage.setItem("agy_info_sidebar_width", finalWidth);
          window.removeEventListener("mousemove", onMouseMove);
          window.removeEventListener("mouseup", onMouseUp);
        }

        window.addEventListener("mousemove", onMouseMove);
        window.addEventListener("mouseup", onMouseUp);
      });
    }
"""

content = content.replace("function init() {", resizer_js + "\n    function init() {\n      initSidebarResizers();")

with open("/home/noir/.gemini/antigravity/scratch/reverie_ui/index.html", "w", encoding="utf-8") as f:
    f.write(content)

print("Updated index.html with resizable sidebars and smooth animations successfully.")
