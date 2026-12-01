(() => {
  const initPortfolio = () => {
    const yearEl = document.getElementById("footerYear");
    if (yearEl) {
      yearEl.textContent = String(new Date().getFullYear());
    }

    const mobileMenuBtn = document.getElementById("mobileMenuBtn");
    const sideNav = document.getElementById("sideNav");
    const navLinks = Array.from(document.querySelectorAll(".side-nav .nav-link"));
    const sections = navLinks
      .map((link) => document.getElementById(link.dataset.section || ""))
      .filter((sec) => sec !== null);

    const setActiveLink = (sectionId) => {
      navLinks.forEach((link) => {
        link.classList.toggle("active", link.dataset.section === sectionId);
      });
    };

    if (mobileMenuBtn && sideNav) {
      mobileMenuBtn.addEventListener("click", () => {
        const isOpen = sideNav.classList.toggle("open");
        mobileMenuBtn.setAttribute("aria-expanded", String(isOpen));
      });
    }

    navLinks.forEach((link) => {
      link.addEventListener("click", () => {
        if (link.dataset.section) {
          setActiveLink(link.dataset.section);
        }
        if (sideNav && mobileMenuBtn && sideNav.classList.contains("open")) {
          sideNav.classList.remove("open");
          mobileMenuBtn.setAttribute("aria-expanded", "false");
        }
      });
    });

    if ("IntersectionObserver" in window && sections.length > 0) {
      const observer = new IntersectionObserver(
        (entries) => {
          const visible = entries
            .filter((entry) => entry.isIntersecting)
            .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top);

          if (visible.length > 0 && visible[0].target.id) {
            setActiveLink(visible[0].target.id);
          }
        },
        {
          rootMargin: "-15% 0px -70% 0px",
          threshold: 0.01
        }
      );

      sections.forEach((sec) => observer.observe(sec));
    }
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initPortfolio);
  } else {
    initPortfolio();
  }
})();
