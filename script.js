(() => {
  const initPortfolioNav = () => {
    const navLinks = Array.from(document.querySelectorAll(".sidebar-nav .nav-link"));
    const sections = navLinks
      .map((link) => {
        const id = link.getAttribute("href")?.replace("#", "");
        return id ? document.getElementById(id) : null;
      })
      .filter(Boolean);

    if (!navLinks.length || !sections.length) return;

    const setActiveLink = (id) => {
      navLinks.forEach((link) => {
        const isMatch = link.getAttribute("href") === `#${id}`;
        link.classList.toggle("active", isMatch);
      });
    };

    navLinks.forEach((link) => {
      link.addEventListener("click", () => {
        const id = link.getAttribute("href")?.replace("#", "");
        if (id) setActiveLink(id);
      });
    });

    if ("IntersectionObserver" in window) {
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
          rootMargin: "-15% 0px -65% 0px",
          threshold: 0.05,
        }
      );

      sections.forEach((section) => observer.observe(section));
    }
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", initPortfolioNav);
  } else {
    initPortfolioNav();
  }
})();
