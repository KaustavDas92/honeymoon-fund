const { storyChapters } = window.WeddingPage.data;
const chapterSectionsRoot = document.getElementById("chapter-sections");
const chapterProgress = document.getElementById("chapter-progress-label");
const chapterProgressBar = document.querySelector(".progress-track");
const chapterProgressFill = document.getElementById("chapter-progress-fill");
const storyEnding = document.getElementById("story-ending");
const showNextAdventure = document.getElementById("show-next-adventure");
const beginStory = document.getElementById("begin-story");
const backToStory = document.getElementById("back-to-story");
const storyStage = document.getElementById("our-story");
const fundStage = document.getElementById("honeymoon-fund");
const chapterScenes = [];
const chapterArrowController = window.WeddingPage.createChapterArrowController(chapterSectionsRoot, chapterScenes);
let activeChapter = 0;
const completedChapters = new Set();

function scrollToSection(section) {
  section.scrollIntoView({
    behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
    block: "start"
  });
}

function revealSection(section) {
  if (section.hidden) {
    section.hidden = false;
    section.classList.remove("section-reveal");
    void section.offsetWidth;
    section.classList.add("section-reveal");
    section.addEventListener("animationend", (event) => {
      if (event.target === section && event.animationName === "section-reveal") {
        section.classList.remove("section-reveal");
      }
    });
  }

  scrollToSection(section);
}

function updateReadChapters() {
  chapterScenes.forEach((chapterScene, index) => {
    const isRead = completedChapters.has(index);
    chapterScene.element.dataset.read = String(isRead);
    chapterScene.element.querySelector(".chapter-kicker").textContent = isRead
      ? `Chapter ${index + 1} · read`
      : `Chapter ${index + 1} of ${storyChapters.length}`;
    chapterScene.nextButton.disabled = index > 0 && !completedChapters.has(index - 1);
  });
  storyEnding.hidden = !completedChapters.has(storyChapters.length - 1);
}

function showChapter(index, shouldScroll) {
  if (index < 0 || index >= chapterScenes.length) {
    return;
  }

  if (activeChapter >= 0 && activeChapter !== index) {
    chapterScenes[activeChapter].stopSlideshow();
  }
  activeChapter = index;
  const activeScene = chapterScenes[activeChapter];
  chapterProgress.textContent = `${String(activeChapter + 1).padStart(2, "0")} / ${String(storyChapters.length).padStart(2, "0")}`;
  chapterProgressBar.setAttribute("aria-valuenow", String(activeChapter + 1));
  chapterProgressFill.style.width = `${((activeChapter + 1) / storyChapters.length) * 100}%`;
  if (shouldScroll) {
    activeScene.heading.focus({ preventScroll: true });
    scrollToSection(activeScene.element);
  }
}

beginStory.addEventListener("click", () => {
  revealSection(storyStage);
});
backToStory.addEventListener("click", () => scrollToSection(storyStage));

showNextAdventure.addEventListener("click", () => {
  revealSection(fundStage);
});

function handleNextChapter(chapterIndex, nextButton, stopSlideshow) {
  nextButton.remove();
  completedChapters.add(chapterIndex);
  updateReadChapters();
  if (chapterIndex === storyChapters.length - 1) {
    revealSection(storyEnding);
    return;
  }
  const nextScene = chapterScenes[chapterIndex + 1].element;
  nextScene.hidden = false;
  nextScene.classList.add("is-awaiting-reveal");
  nextScene.setAttribute("aria-hidden", "true");
  stopSlideshow();
  chapterArrowController.animate(chapterIndex, chapterIndex + 1, () => {
    nextScene.classList.remove("is-awaiting-reveal");
    nextScene.removeAttribute("aria-hidden");
    nextScene.classList.add("is-revealing");
    nextScene.addEventListener("animationend", (event) => {
      if (event.target === nextScene && event.animationName === "chapter-reveal") {
        nextScene.classList.remove("is-revealing");
        chapterArrowController.updateAll();
      }
    }, { once: true });
    showChapter(chapterIndex + 1, false);
    chapterScenes[chapterIndex + 1].heading.focus({ preventScroll: true });
  });
}

storyChapters.forEach((chapter, index) => {
  chapterScenes.push(window.WeddingPage.createChapterScene(
    chapter, index, window.WeddingPage.data, chapterSectionsRoot, handleNextChapter
  ));
});
updateReadChapters();
showChapter(0, false);

const chapterObserver = new IntersectionObserver((entries) => {
  const visibleChapters = entries
    .filter((entry) => entry.isIntersecting && !entry.target.classList.contains("is-awaiting-reveal"))
    .sort((left, right) => right.intersectionRatio - left.intersectionRatio);
  if (visibleChapters.length > 0) {
    showChapter(Number(visibleChapters[0].target.dataset.chapterIndex), false);
  }
}, { rootMargin: "-30% 0px -45% 0px", threshold: 0 });

chapterScenes.forEach((chapterScene) => chapterObserver.observe(chapterScene.element));

// Add your payment URL here to show the contribution button.
const contributionUrl = "";
const contributeLink = document.getElementById("contribute-link");

if (contributionUrl) {
  contributeLink.href = contributionUrl;
  contributeLink.style.display = "inline-block";
}
