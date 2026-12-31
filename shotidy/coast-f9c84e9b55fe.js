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
