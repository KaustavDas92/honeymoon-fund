(function (app) {
  app.createChapterScene = function (chapter, chapterIndex, data, chapterSectionsRoot, onNextChapter) {
    const { storyChapters, photos, chapterPhotoGroups } = data;
    const scene = document.createElement("div");
    const copyColumn = document.createElement("div");
    const copy = document.createElement("article");
    const kicker = document.createElement("p");
    const heading = document.createElement("h3");
    const storyText = document.createElement("p");
    const album = document.createElement("div");
    const albumFrame = document.createElement("div");
    const albumTopline = document.createElement("div");
    const albumName = document.createElement("span");
    const albumChapterNumber = document.createElement("span");
    const albumImage = document.createElement("img");
    const albumCaptionOverlay = document.createElement("div");
    const albumCaptionLabel = document.createElement("p");
    const albumChapterTitle = document.createElement("h3");
    const albumTransport = document.createElement("div");
    const albumControls = document.createElement("div");
    const previousPhoto = document.createElement("button");
    const playSlideshow = document.createElement("button");
    const nextPhoto = document.createElement("button");
    const albumMeta = document.createElement("div");
    const albumCaption = document.createElement("p");
    const albumCount = document.createElement("p");
    const albumProgress = document.createElement("div");
    const albumProgressFill = document.createElement("div");
    const thumbnailRail = document.createElement("div");
    const albumHint = document.createElement("p");
    const navigation = document.createElement("div");
    const nextChapter = document.createElement("button");
    const photosForChapter = chapterPhotoGroups[chapterIndex];
    const imagePathFor = (fileName) => `assets/chapters/chapter-${chapterIndex + 1}/${encodeURIComponent(fileName)}`;
    const thumbnailButtons = [];
    let activePhoto = 0;
    let photoRequestId = 0;
    let slideshowTimer;

    scene.className = "chapter-section";
    scene.id = `chapter-scene-${chapterIndex + 1}`;
    scene.dataset.read = "false";
    scene.dataset.chapterIndex = String(chapterIndex);
    scene.hidden = chapterIndex !== 0;
    scene.setAttribute("role", "group");
    scene.setAttribute("aria-label", `Chapter ${chapterIndex + 1} of ${storyChapters.length}: ${chapter.title}`);

    copy.className = "chapter-copy";
    kicker.className = "chapter-kicker";
    heading.tabIndex = -1;
    storyText.className = "chapter-text";
    heading.textContent = chapter.title;
    storyText.textContent = chapter.text;
    copy.append(kicker, heading, storyText);
    copyColumn.className = "chapter-copy-column";
    copyColumn.append(copy);

    album.className = "album";
    album.setAttribute("role", "region");
    album.setAttribute("aria-label", `Photos from chapter ${chapterIndex + 1}: ${chapter.title}`);
    albumFrame.className = "album-frame";
    albumTopline.className = "album-topline";
    albumName.textContent = "Our album";
    albumChapterNumber.textContent = `Chapter ${String(chapterIndex + 1).padStart(2, "0")}`;
    albumTopline.append(albumName, albumChapterNumber);
    albumImage.className = "album-image";
    albumImage.alt = "";
    albumImage.decoding = "async";
    albumCaptionOverlay.className = "album-caption-overlay";
    albumCaptionLabel.textContent = "A moment from the journey";
    albumChapterTitle.textContent = chapter.title;
    albumCaptionOverlay.append(albumCaptionLabel, albumChapterTitle);
    previousPhoto.className = "photo-arrow-button photo-arrow-previous";
    previousPhoto.type = "button";
    previousPhoto.setAttribute("aria-label", "Show previous photo");
    previousPhoto.textContent = "←";
    nextPhoto.className = "photo-arrow-button photo-arrow-next";
    nextPhoto.type = "button";
    nextPhoto.setAttribute("aria-label", "Show next photo");
    nextPhoto.textContent = "→";
    albumFrame.append(albumTopline, albumImage, previousPhoto, nextPhoto, albumCaptionOverlay);

    albumTransport.className = "album-transport";
    albumControls.className = "album-controls";
    playSlideshow.className = "round-control";
    playSlideshow.type = "button";
    playSlideshow.setAttribute("aria-label", "Play slideshow");
    playSlideshow.setAttribute("aria-pressed", "false");
    playSlideshow.textContent = "▶";
    albumControls.append(playSlideshow);
    albumMeta.className = "album-meta";
    albumCaption.className = "album-caption";
    albumCaption.setAttribute("aria-live", "polite");
    albumCount.className = "album-count";
    albumMeta.append(albumCaption, albumCount);
    albumTransport.append(albumControls, albumMeta);

    albumProgress.className = "album-progress";
    albumProgress.setAttribute("role", "progressbar");
    albumProgress.setAttribute("aria-label", "Photo position");
    albumProgress.setAttribute("aria-valuemin", "1");
    albumProgress.setAttribute("aria-valuemax", String(photosForChapter.length));
    albumProgress.setAttribute("aria-valuenow", "1");
    albumProgressFill.className = "album-progress-fill";
    albumProgress.append(albumProgressFill);
    thumbnailRail.className = "thumbnail-rail";
    thumbnailRail.setAttribute("aria-label", "Choose a photo");
    copyColumn.append(thumbnailRail);
    albumHint.className = "album-hint";
    albumHint.textContent = "Use ← → keys to browse";
    album.append(albumFrame, albumTransport, albumProgress, albumHint);

    navigation.className = "chapter-navigation";
    nextChapter.className = "chapter-step-button";
    nextChapter.type = "button";
    nextChapter.disabled = chapterIndex > 0;
    nextChapter.setAttribute(
      "aria-label",
      chapterIndex === storyChapters.length - 1 ? "Finish our story" : "Continue to next chapter"
    );
    const nextLabel = document.createElement("span");
    nextLabel.textContent = chapterIndex === storyChapters.length - 1 ? "Finish our story" : "Next chapter";
    const nextArrow = document.createElement("span");
    nextArrow.className = "chapter-arrow-icon";
    nextArrow.setAttribute("aria-hidden", "true");
    nextArrow.textContent = "↓";
    nextChapter.append(nextLabel, nextArrow);
    navigation.append(nextChapter);
    scene.append(copyColumn, album, navigation);
    chapterSectionsRoot.append(scene);

    function stopSlideshow() {
      if (slideshowTimer) {
        window.clearInterval(slideshowTimer);
        slideshowTimer = undefined;
        playSlideshow.textContent = "▶";
        playSlideshow.setAttribute("aria-label", "Play slideshow");
        playSlideshow.setAttribute("aria-pressed", "false");
      }
    }

    function showPhoto(index, direction) {
      activePhoto = (index + photosForChapter.length) % photosForChapter.length;
      const photoIndex = photosForChapter[activePhoto];
      const fileName = photos[photoIndex];
      const requestId = ++photoRequestId;
      const imageSource = imagePathFor(fileName);
      const incomingImage = new Image();
      incomingImage.onload = () => {
        if (requestId !== photoRequestId) {
          return;
        }
        albumImage.style.setProperty("--photo-slide-offset", direction < 0 ? "-28px" : "28px");
        albumImage.classList.remove("is-entering");
        void albumImage.offsetWidth;
        albumImage.alt = `Photo ${activePhoto + 1} from ${chapter.title}`;
        albumImage.addEventListener("animationend", (event) => {
          if (event.target === albumImage && requestId === photoRequestId) {
            albumImage.classList.remove("is-entering");
          }
        }, { once: true });
        albumImage.classList.add("is-entering");
        albumImage.onerror = () => {
          if (requestId === photoRequestId) {
            albumImage.classList.remove("is-entering");
            albumImage.alt = "This photo could not be loaded";
            albumCaption.textContent = `Could not load ${fileName}. Keep the assets folder beside this page.`;
          }
        };
        albumImage.src = imageSource;
      };
      incomingImage.onerror = () => {
        if (requestId === photoRequestId) {
          albumCaption.textContent = `Could not load ${fileName}. Keep the assets folder beside this page.`;
        }
      };
      incomingImage.src = imageSource;
      albumCaption.textContent = `Photo ${activePhoto + 1} of ${photosForChapter.length} from this chapter`;
      albumCount.textContent = `${activePhoto + 1} / ${photosForChapter.length}`;
      albumProgress.setAttribute("aria-valuenow", String(activePhoto + 1));
      albumProgressFill.style.width = `${((activePhoto + 1) / photosForChapter.length) * 100}%`;
      thumbnailButtons.forEach((button, buttonIndex) => {
        const selected = buttonIndex === activePhoto;
        button.setAttribute("aria-pressed", String(selected));
        if (selected) {
          const railBounds = thumbnailRail.getBoundingClientRect();
          const buttonBounds = button.getBoundingClientRect();
          if (buttonBounds.left < railBounds.left) {
            thumbnailRail.scrollLeft += buttonBounds.left - railBounds.left;
          } else if (buttonBounds.right > railBounds.right) {
            thumbnailRail.scrollLeft += buttonBounds.right - railBounds.right;
          }
        }
      });
    }

    photosForChapter.forEach((photoIndex, index) => {
      const thumbnailButton = document.createElement("button");
      const thumbnail = document.createElement("img");
      thumbnailButton.className = "thumbnail-button";
      thumbnailButton.type = "button";
      thumbnailButton.setAttribute(
        "aria-label",
        `Show photo ${index + 1} of ${photosForChapter.length} in ${chapter.title}`
      );
      thumbnailButton.setAttribute("aria-pressed", "false");
      thumbnail.src = imagePathFor(photos[photoIndex]);
      thumbnail.alt = "";
      thumbnail.loading = "lazy";
      thumbnail.addEventListener("error", () => {
        thumbnailButton.disabled = true;
        thumbnailButton.setAttribute("aria-label", `Photo ${index + 1} could not be loaded`);
      });
      thumbnailButton.append(thumbnail);
      thumbnailButton.addEventListener("click", () => showPhoto(index, index < activePhoto ? -1 : 1));
      thumbnailRail.append(thumbnailButton);
      thumbnailButtons.push(thumbnailButton);
    });

    previousPhoto.addEventListener("click", () => showPhoto(activePhoto - 1, -1));
    nextPhoto.addEventListener("click", () => showPhoto(activePhoto + 1, 1));
    playSlideshow.addEventListener("click", () => {
      if (slideshowTimer) {
        stopSlideshow();
      } else {
        showPhoto(activePhoto + 1, 1);
        slideshowTimer = window.setInterval(() => showPhoto(activePhoto + 1, 1), 3500);
        playSlideshow.textContent = "Ⅱ";
        playSlideshow.setAttribute("aria-label", "Pause slideshow");
        playSlideshow.setAttribute("aria-pressed", "true");
      }
    });
    album.addEventListener("keydown", (event) => {
      if (event.key === "ArrowLeft") {
        showPhoto(activePhoto - 1, -1);
      } else if (event.key === "ArrowRight") {
        showPhoto(activePhoto + 1, 1);
      }
    });
    nextChapter.addEventListener("click", () => onNextChapter(chapterIndex, nextChapter, stopSlideshow));

    showPhoto(0, 1);
    return { element: scene, heading, nextButton: nextChapter, stopSlideshow };
  };
})(window.WeddingPage = window.WeddingPage || {});
