document.addEventListener("DOMContentLoaded", function () {


  if (window.lucide) {
    window.lucide.createIcons();
  }


  const menuToggle = document.getElementById("menuToggle");
  const navLinks = document.getElementById("navLinks");


  if (!menuToggle || !navLinks) return;


  menuToggle.setAttribute("aria-expanded", "false");


  menuToggle.addEventListener("click", function (event) {
    event.stopPropagation();


    const isOpen = navLinks.classList.toggle("open");


    menuToggle.setAttribute("aria-expanded", String(isOpen));
  });


  navLinks.querySelectorAll("a").forEach(function (link) {
    link.addEventListener("click", function () {
      navLinks.classList.remove("open");
      menuToggle.setAttribute("aria-expanded", "false");
    });
  });


  document.addEventListener("click", function (event) {
    if (
      !navLinks.contains(event.target) &&
      !menuToggle.contains(event.target)
    ) {
      navLinks.classList.remove("open");
      menuToggle.setAttribute("aria-expanded", "false");
    }
  });


  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape") {
      navLinks.classList.remove("open");
      menuToggle.setAttribute("aria-expanded", "false");
    }
  });


});