(function (app) {
  app.createChapterArrowController = function (chapterSectionsRoot, chapterScenes) {
    const chapterArrowRecords = [];
    const desktopDuration = 2500;
    const mobileDuration = 1000;

    function animateChapterArrow(fromIndex, toIndex, onReach) {
      const svgNamespace = "http://www.w3.org/2000/svg";
      const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const mobileLayout = window.matchMedia("(max-width: 760px)").matches;
      const duration = reducedMotion ? 1 : mobileLayout ? mobileDuration : desktopDuration;

      const svg = document.createElementNS(svgNamespace, "svg");
      const definitions = document.createElementNS(svgNamespace, "defs");
      const marker = document.createElementNS(svgNamespace, "marker");
      const arrowHead = document.createElementNS(svgNamespace, "path");
      const arrow = document.createElementNS(svgNamespace, "path");
      const markerId = `chapter-arrowhead-${fromIndex}-${toIndex}`;
      svg.classList.add("chapter-flight-arrow");
      svg.setAttribute("aria-hidden", "true");
      marker.setAttribute("id", markerId);
      marker.setAttribute("markerWidth", "22");
      marker.setAttribute("markerHeight", "22");
      marker.setAttribute("refX", "1");
      marker.setAttribute("refY", "10");
      marker.setAttribute("orient", "auto");
      marker.setAttribute("markerUnits", "userSpaceOnUse");
      marker.setAttribute("viewBox", "0 0 22 22");
      marker.setAttribute("opacity", "0");
      arrowHead.setAttribute("d", "M 2 2 L 20 11 L 2 20 Z");
      marker.append(arrowHead);
      definitions.append(marker);
      arrow.setAttribute("pathLength", "1");
      arrow.setAttribute("marker-end", `url(#${markerId})`);
      arrow.style.strokeDashoffset = "1";
      svg.append(definitions, arrow);
      chapterSectionsRoot.append(svg);
      const arrowRecord = { fromIndex, toIndex, svg, arrow };
      chapterArrowRecords.push(arrowRecord);
      updateChapterArrow(arrowRecord);
      animateScrollAlongArrow(arrowRecord, duration, marker, onReach);
    }

    function updateChapterArrow(arrowRecord) {
      const previousScene = chapterScenes[arrowRecord.fromIndex].element;
      const nextScene = chapterScenes[arrowRecord.toIndex].element;
      const previousCopy = previousScene.querySelector(".chapter-copy");
      const nextCopy = nextScene.querySelector(".chapter-copy");
      const previousAlbum = previousScene.querySelector(".album");
      const nextSceneBounds = nextScene.getBoundingClientRect();
      const containerBounds = chapterSectionsRoot.getBoundingClientRect();
      const previousBounds = previousCopy.getBoundingClientRect();
      const nextBounds = nextCopy.getBoundingClientRect();
      const previousSceneBounds = previousScene.getBoundingClientRect();
      const width = chapterSectionsRoot.clientWidth;
      const height = chapterSectionsRoot.scrollHeight;
      const mobileLayout = window.matchMedia("(max-width: 760px)").matches;
      const arrowHeadLength = 20;
      const startY = previousBounds.bottom - containerBounds.top;
      const endX = nextBounds.left + nextBounds.width / 2 - containerBounds.left;
      const endY = nextBounds.top - containerBounds.top - (mobileLayout ? 0 : arrowHeadLength);
      let pathData;

      if (mobileLayout) {
        const previousAlbumBounds = previousAlbum.getBoundingClientRect();
        const startX = previousAlbumBounds.left + previousAlbumBounds.width / 2 - containerBounds.left;
        const mobileStartY = previousAlbumBounds.bottom - containerBounds.top;
        pathData = `M ${startX} ${mobileStartY} L ${endX} ${endY - arrowHeadLength}`;
      } else {
        const previousAlbumBounds = previousAlbum.getBoundingClientRect();
        const previousCopyIsLeft = previousBounds.left < previousAlbumBounds.left;
        const outwardDirection = previousCopyIsLeft ? -1 : 1;
        const travelDirection = -outwardDirection;
        const startX = (previousCopyIsLeft ? previousBounds.left : previousBounds.right) - containerBounds.left;

        const middleY = (previousSceneBounds.bottom + nextSceneBounds.top) / 2 - containerBounds.top;
        const outerMidY = startY + (middleY - startY) * 0.38;
        const topRadiusY = outerMidY - startY;
        const bottomRadiusY = middleY - outerMidY;

        // 1. Top-left rounded C-curve
        const originalRadiusY = (middleY - startY) / 2;
        const outerSpread = Math.max(85, originalRadiusY * 0.25);
        const outerX = previousCopyIsLeft ? startX - outerSpread : startX + outerSpread;
        const horizontalLead = outerSpread * 0.75;

        // 2. Extended horizontal stretch across the page
        const middleX = width * (previousCopyIsLeft ? 0.68 : 0.32);
        const horizontalJoin = Math.max(outerSpread * 0.85, Math.abs(middleX - outerX) * 0.45);

        // 3. Larger, deeper lower C-curve with a shorter diagonal entry at the tip
        const lowerDrop = Math.max(1, endY - middleY);
        const lowerMidY = middleY + lowerDrop * 0.50;
        const lowerOuterX = previousCopyIsLeft ? width * 1 : width * 0.14;
        const lowerSpread = Math.abs(lowerOuterX - endX);

        const lowerHorizontalExit = Math.max(70, Math.abs(lowerOuterX - middleX) * 0.7);
        const lowerTopArc = (lowerMidY - middleY) * 0.65;
        const lowerBottomArc = (endY - lowerMidY) * 0.95;

        // Shortens the final diagonal tail while keeping the downward angle
        const arrowAnglePullX = lowerSpread * 0.25 - 30;
        const arrowAngleDropY = Math.max(16, (endY - lowerMidY) * 0.45) + 30;

        pathData = [
          `M ${startX} ${startY}`,
          // Top-left C (top half - unchanged height)
          `C ${startX + outwardDirection * horizontalLead} ${startY}, ${outerX} ${outerMidY - topRadiusY * 0.48}, ${outerX} ${outerMidY}`,
          // Top-left C (bottom half - reduced vertical height)
          `C ${outerX} ${outerMidY + bottomRadiusY * 0.8}, ${outerX + travelDirection * horizontalJoin} ${middleY}, ${middleX} ${middleY}`,
          // Lower C (top half) -> sweeps wide out to lowerOuterX
          `C ${middleX + travelDirection * lowerHorizontalExit} ${middleY}, ${lowerOuterX} ${lowerMidY - lowerTopArc}, ${lowerOuterX} ${lowerMidY}`,
          // Lower C (bottom half) -> stays rounded longer and finishes with a short diagonal tip
          `C ${lowerOuterX} ${lowerMidY + lowerBottomArc}, ${endX + travelDirection * arrowAnglePullX} ${endY - arrowAngleDropY}, ${endX + 30} ${endY - 10}`,
        ].join(" ");
      }

      arrowRecord.svg.setAttribute("width", String(width));
      arrowRecord.svg.setAttribute("height", String(height));
      arrowRecord.svg.setAttribute("viewBox", `0 0 ${width} ${height}`);
      arrowRecord.svg.style.width = `${width}px`;
      arrowRecord.svg.style.height = `${height}px`;
      arrowRecord.arrow.setAttribute("d", pathData);
    }


    function animateScrollAlongArrow(arrowRecord, duration, marker, onReach) {
      const documentStyle = document.documentElement.style;
      const previousScrollBehavior = documentStyle.scrollBehavior;
      const arrow = arrowRecord.arrow;
      const svg = arrowRecord.svg;
      // Keep the arrow's leading point at its starting screen position as the viewport follows it.
      const arrowStartY = svg.getBoundingClientRect().top + arrow.getPointAtLength(0).y;
      const startTime = performance.now();
      documentStyle.scrollBehavior = "auto";

      function step(timestamp) {
        const progress = Math.max(0, Math.min((timestamp - startTime) / duration, 1));
        arrow.style.strokeDashoffset = String(1 - progress);
        const arrowY = svg.getBoundingClientRect().top + arrow.getPointAtLength(arrow.getTotalLength() * progress).y;
        const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
        const targetPosition = Math.max(0, Math.min(maxScroll, window.scrollY + arrowY - arrowStartY));
        window.scrollTo(0, targetPosition);
        if (progress < 1) {
          window.requestAnimationFrame(step);
          return;
        }
        marker.setAttribute("opacity", "1");
        documentStyle.scrollBehavior = previousScrollBehavior;
        onReach();
      }

      window.requestAnimationFrame(step);
    }
    window.addEventListener("resize", () => chapterArrowRecords.forEach(updateChapterArrow), { passive: true });
    const resizeObserver = new ResizeObserver(() => chapterArrowRecords.forEach(updateChapterArrow));
    resizeObserver.observe(chapterSectionsRoot);
    return {
      animate: animateChapterArrow,
      updateAll: () => chapterArrowRecords.forEach(updateChapterArrow)
    };
  };
})(window.WeddingPage = window.WeddingPage || {});
