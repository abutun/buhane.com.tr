// Cached 2026122803 and 2026123101 pages share this path on a cache miss.
// The current page uses an independent, content-addressed script.
if (document.querySelector(".nav-pill")) {
  if (!window.CSS?.supports("selector(:has(*))")) {
    document.documentElement.classList.add("workbench-page");
  }
  const navigationDialog = document.querySelector("#mobile-navigation");
  const navigationOpenButton = document.querySelector("[data-open-navigation]");
  const navigationCloseButtons = document.querySelectorAll("[data-close-navigation]");
  const navPill = document.querySelector(".nav-pill");

  navigationOpenButton?.addEventListener("click", () => {
    navigationDialog?.showModal();
  });

  // The menu trigger disappears when the desktop links become visible.
  window.matchMedia("(min-width: 60rem)").addEventListener("change", (event) => {
    if (event.matches && navigationDialog?.open) {
      navigationDialog.close();
      navPill?.querySelector(".nav-link")?.focus({ preventScroll: true });
    }
  });

  navigationCloseButtons.forEach((button) => {
    button.addEventListener("click", () => navigationDialog?.close());
  });

  navigationDialog?.addEventListener("click", (event) => {
    if (event.target === navigationDialog) {
      navigationDialog.close();
    }
  });

  let ticking = false;
  const updateNavigationSurface = () => {
    navPill?.classList.toggle("is-scrolled", window.scrollY > 24);
    ticking = false;
  };

  window.addEventListener(
    "scroll",
    () => {
      if (!ticking) {
        window.requestAnimationFrame(updateNavigationSurface);
        ticking = true;
      }
    },
    { passive: true },
  );
} else if (document.querySelector(".masthead") && document.querySelector(".tour__steps")) {
  const menu = document.querySelector("#mobile-navigation");
  const trigger = document.querySelector("[data-open-navigation]");

  if (typeof menu.showModal === "function") {
    trigger.closest(".masthead").classList.add("is-interactive");
    trigger.hidden = false;
    trigger.addEventListener("click", () => menu.showModal());
    menu.addEventListener("click", (event) => {
      if (event.target === menu || event.target.closest("[data-close-navigation]")) {
        menu.close();
      }
    });

    // The desktop navigation replaces the trigger when there is enough space.
    new ResizeObserver(() => {
      if (menu.open && !trigger.getClientRects().length) {
        menu.close();
        document.querySelector(".nav-links a").focus({ preventScroll: true });
      }
    }).observe(trigger);
  }

  // Without scripting, all three illustrated steps remain in reading order.
  const steps = document.querySelector(".tour__steps");
  const tabs = Array.from(steps.querySelectorAll("button"));
  const panels = tabs.map((tab) => document.getElementById(tab.getAttribute("aria-controls")));

  function selectStep(index) {
    tabs.forEach((tab, i) => {
      const active = i === index;
      tab.setAttribute("aria-selected", String(active));
      tab.tabIndex = active ? 0 : -1;
      panels[i].hidden = !active;
    });
  }

  tabs.forEach((tab, index) => {
    tab.setAttribute("role", "tab");
    panels[index].setAttribute("role", "tabpanel");
    panels[index].setAttribute("aria-labelledby", tab.id);
    panels[index].tabIndex = 0;
    tab.addEventListener("click", () => selectStep(index));
    tab.addEventListener("keydown", (event) => {
      let next;
      switch (event.key) {
        case "ArrowRight": next = (index + 1) % tabs.length; break;
        case "ArrowLeft": next = (index + tabs.length - 1) % tabs.length; break;
        case "Home": next = 0; break;
        case "End": next = tabs.length - 1; break;
        default: return;
      }
      event.preventDefault();
      selectStep(next);
      tabs[next].focus();
    });
  });

  steps.closest(".tour").classList.add("is-interactive");
  steps.setAttribute("role", "tablist");
  selectStep(tabs.findIndex((tab) => tab.id === "step-compare"));
  steps.hidden = false;
}
