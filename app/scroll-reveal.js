"use client";

import { useEffect } from "react";

export default function ScrollReveal() {
  useEffect(() => {
    const elements = Array.from(document.querySelectorAll("[data-reveal]"));
    if (
      elements.length === 0 ||
      !("IntersectionObserver" in window) ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }

    document.documentElement.classList.add("has-scroll-reveal");
    function reveal(element) {
      element.classList.add("is-revealed");
      observer.unobserve(element);
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            reveal(entry.target);
          }
        });
      },
      { rootMargin: "0px 0px 12% 0px", threshold: 0.08 },
    );

    elements.forEach((element) => observer.observe(element));
    function revealSkippedElements() {
      elements.forEach((element) => {
        if (!element.classList.contains("is-revealed") && element.getBoundingClientRect().bottom < 0) {
          reveal(element);
        }
      });
    }
    window.addEventListener("scroll", revealSkippedElements, { passive: true });
    revealSkippedElements();

    return () => {
      window.removeEventListener("scroll", revealSkippedElements);
      observer.disconnect();
      document.documentElement.classList.remove("has-scroll-reveal");
      elements.forEach((element) => element.classList.remove("is-revealed"));
    };
  }, []);

  return null;
}
