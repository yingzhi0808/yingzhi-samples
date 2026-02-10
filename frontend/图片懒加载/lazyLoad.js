function lazyLoad() {
  const imgs = document.querySelectorAll(".lazy");

  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          const img = entry.target;
          img.src = img.dataset.src;
          img.srcset = img.dataset.srcset;
          img.classList.remove("lazy");
          observer.unobserve(img);
        }
      });
    });

    imgs.forEach((img) => observer.observe(img));
  } else {
    imgs.forEach((img) => {
      const rect = img.getBoundingClientRect();
      const imgTop = rect.top;

      if (imgTop <= window.innerHeight && imgTop > 0) {
        img.src = img.dataset.src;
        img.srcset = img.dataset.srcset;
        img.classList.remove("lazy");
      }
    });
  }
}

if ("IntersectionObserver" in window) {
  lazyLoad();
} else {
  window.addEventListener("load", lazyLoad);
  window.addEventListener("scroll", lazyLoad);
  window.addEventListener("resize", lazyLoad);
}
