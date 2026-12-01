// ── Tab Navigation, Deferred PDF Loading & Touch Interactivity ──────────
document.addEventListener("DOMContentLoaded", () => {
  const navLinks = document.querySelectorAll(".nav-link");
  const tabs     = document.querySelectorAll(".tab-content");

  // Load any deferred iframes inside a tab only when that tab is activated
  // (prevents auto-downloads and speeds up initial page load)
  const hydrateDeferredMedia = (container) => {
    if (!container) return;
    container.querySelectorAll("iframe[data-src]").forEach((frame) => {
      if (!frame.getAttribute("src")) {
        frame.setAttribute("src", frame.getAttribute("data-src"));
      }
    });
  };

  const activateTab = (target) => {
    navLinks.forEach((btn) => {
      const isMatch = btn.getAttribute("data-tab") === target;
      btn.classList.toggle("active", isMatch);
      btn.setAttribute("aria-selected", String(isMatch));
    });

    tabs.forEach((tab) => {
      const isMatch = tab.id === `tab-${target}`;
      tab.classList.toggle("active", isMatch);
      tab.style.display = isMatch ? "block" : "none";
      if (isMatch) {
        hydrateDeferredMedia(tab);
      }
    });
  };

  // Initialize default active tab cleanly on load
  const initialBtn = document.querySelector(".nav-link.active");
  if (initialBtn) {
    activateTab(initialBtn.getAttribute("data-tab"));
  }

  navLinks.forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = btn.getAttribute("data-tab");
      activateTab(target);

      // Scroll smoothly to top on tab change for mobile & desktop
      window.scrollTo({ top: 0, behavior: "smooth" });
      const main = document.querySelector(".main");
      if (main) main.scrollTo({ top: 0, behavior: "smooth" });
    });
  });

  // Shiftboard stream mouse drag & horizontal scrolling support
  const shiftboardTrack = document.querySelector(".marec-shiftboard-track");
  const shiftboardList  = document.getElementById("projectLoopList");

  if (shiftboardTrack && shiftboardList) {
    let isDown = false;
    let startX = 0;
    let scrollLeft = 0;

    shiftboardTrack.addEventListener("mousedown", (e) => {
      isDown = true;
      shiftboardTrack.classList.add("active");
      startX = e.pageX - shiftboardTrack.offsetLeft;
      scrollLeft = shiftboardTrack.scrollLeft;
    });

    shiftboardTrack.addEventListener("mouseleave", () => {
      isDown = false;
      shiftboardTrack.classList.remove("active");
    });

    shiftboardTrack.addEventListener("mouseup", () => {
      isDown = false;
      shiftboardTrack.classList.remove("active");
    });

    shiftboardTrack.addEventListener("mousemove", (e) => {
      if (!isDown) return;
      e.preventDefault();
      const x = e.pageX - shiftboardTrack.offsetLeft;
      const walk = (x - startX) * 1.8;
      shiftboardTrack.scrollLeft = scrollLeft - walk;
    });
  }

  // Contract & Freelance Portal logo fallback
  const portalLogo = document.querySelector("#tab-contract-site .portal-brand-logo");
  if (portalLogo) {
    const fallbackSrc =
      "https://raw.githubusercontent.com/markreciopro/Portfolio/main/Gemini_Generated_Image_noss7snoss7snoss.jpg";

    portalLogo.addEventListener("error", () => {
      if (portalLogo.dataset.fallbackApplied === "true") return;
      portalLogo.dataset.fallbackApplied = "true";
      portalLogo.classList.add("is-fallback");
      portalLogo.src = fallbackSrc;
    });
  }
});
