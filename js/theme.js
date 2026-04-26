/* ==========================================================================
   1. ТЕМНАЯ/СВЕТЛАЯ ТЕМА
   ========================================================================== */
import { initBurgerMenu } from "./utils.js";

const themeToggle = document.getElementById("themeToggle");
const currentTheme = localStorage.getItem("theme") || "light";

const moonIcon = "☾";
const sunIcon = "☀";

if (currentTheme === "dark") {
  document.documentElement.setAttribute("data-theme", "dark");
  if (themeToggle) themeToggle.textContent = sunIcon;
} else if (themeToggle) {
  themeToggle.textContent = moonIcon;
}

if (themeToggle) {
  themeToggle.addEventListener("click", () => {
    let theme = document.documentElement.getAttribute("data-theme");

    if (theme === "dark") {
      document.documentElement.setAttribute("data-theme", "light");
      localStorage.setItem("theme", "light");
      themeToggle.textContent = moonIcon;
    } else {
      document.documentElement.setAttribute("data-theme", "dark");
      localStorage.setItem("theme", "dark");
      themeToggle.textContent = sunIcon;
    }
  });
}

document.addEventListener("DOMContentLoaded", () => {
  initBurgerMenu();

  const currentUrl = window.location.href.split("#")[0];
  const navLinks = document.querySelectorAll(
    ".nav a:not(.logo), .mobile-menu a",
  );

  navLinks.forEach((link) => {
    const linkUrl = link.href.split("#")[0];

    if (currentUrl === linkUrl) {
      link.classList.add("active");
    } else if (
      window.location.pathname.endsWith("/") &&
      linkUrl.endsWith("index.html")
    ) {
      link.classList.add("active");
    }
  });
});
