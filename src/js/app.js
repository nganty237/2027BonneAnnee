import { CARD_TEMPLATES, DEFAULT_MESSAGE, DEFAULT_SIGNATURE, MESSAGE_SUGGESTIONS, RECIPIENTS } from "./templates.js";
import { drawCard, getPhotoPanRange, getPhotoViewport } from "./card-renderer.js";
import { loadPhotoFile, releasePhoto } from "./photos.js";
import { downloadCard, prepareWhatsAppLink, shareCard, supportsFileSharing } from "./share.js";

const canvas = document.querySelector("#card-canvas");
const studio = document.querySelector(".studio");
const previewPanel = document.querySelector(".preview-panel");
const previewStage = document.querySelector(".preview-stage");
const photoDragLayer = document.querySelector("#photo-drag-layer");
const previewPhotoHint = document.querySelector("#preview-photo-hint");
const templateGrid = document.querySelector(".template-grid");
const templatePreviewCanvases = [...document.querySelectorAll("[data-template-preview]")];
const templatePreviewSource = document.createElement("canvas");
const mobileCarouselQuery = window.matchMedia("(max-width: 760px)");
const mobileStepSections = [...document.querySelectorAll(".mobile-step")];
const mobileStepNavButtons = [...document.querySelectorAll(".mobile-editor-nav [data-mobile-step-target]")];
const messageIdeasDisclosure = document.querySelector("#message-ideas");
const styleOptionsDisclosure = document.querySelector("#style-options");
const mobilePhotoStepButton = document.querySelector("#mobile-photo-step-button");
const mobilePhotoTools = document.querySelector("#mobile-photo-tools");
const photoInput = document.querySelector("#photo-input");
const uploadLabel = document.querySelector("#upload-label");
const photoStatus = document.querySelector("#photo-status");
const adjustPhotoButton = document.querySelector("#adjust-photo-button");
const clearPhotoButton = document.querySelector("#clear-photo");
const messageInput = document.querySelector("#message-input");
const recipientNameInput = document.querySelector("#recipient-name");
const messageSuggestions = document.querySelector("#message-suggestions");
const ideasTitle = document.querySelector("#ideas-title");
const signatureInput = document.querySelector("#signature-input");
const messageCount = document.querySelector("#message-count");
const statusMessage = document.querySelector("#status-message");
const fallbackWhatsApp = document.querySelector("#fallback-whatsapp");
const mobileStatusMessage = document.querySelector("#mobile-status-message");
const mobileFallbackWhatsApp = document.querySelector("#mobile-fallback-whatsapp");
const downloadButton = document.querySelector("#download-button");
const shareButton = document.querySelector("#share-button");

const state = {
  templateId: "nouveau-jour",
  format: "portrait",
  recipient: "family",
  recipientName: "",
  decoration: "none",
  photoFit: "contain",
  photoPan: { x: 0, y: 0 },
  photo: null,
  message: DEFAULT_MESSAGE,
  signature: DEFAULT_SIGNATURE,
};

let renderFrame = 0;
let photoRequest = 0;
let photoDrag = null;
let templateScrollTimer = 0;
const visibleTemplatePreviews = new Set();

const templatePreviewObserver = "IntersectionObserver" in window
  ? new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting && entry.intersectionRatio >= .15) {
          visibleTemplatePreviews.add(entry.target);
          drawTemplatePreview(entry.target);
        } else {
          visibleTemplatePreviews.delete(entry.target);
        }
      });
    }, { root: templateGrid, threshold: [.15] })
  : null;

function setStatus(message) {
  statusMessage.textContent = message;
  mobileStatusMessage.textContent = message;
}

function setPhotoStatus(message) {
  photoStatus.textContent = message;
}

function setMobileDetailedPreview(open) {
  studio.classList.toggle("mobile-preview-open", open);
  adjustPhotoButton.setAttribute("aria-expanded", String(open));
  adjustPhotoButton.textContent = open ? "Masquer l’aperçu détaillé" : "Ajuster le cadrage";
}

function setMobileEditorStep(step, { scroll = true } = {}) {
  if (!mobileCarouselQuery.matches) return;
  studio.dataset.mobileStepActive = step;
  mobileStepSections.forEach((section) => {
    section.classList.toggle("is-active", section.dataset.mobileStep === step);
  });
  mobileStepNavButtons.forEach((button) => {
    const active = button.dataset.mobileStepTarget === step;
    button.classList.toggle("is-active", active);
    if (active) button.setAttribute("aria-current", "step");
    else button.removeAttribute("aria-current");
  });
  if (step !== "personnaliser") setMobileDetailedPreview(false);
  if (scroll) {
    requestAnimationFrame(() => {
      document.getElementById(`mobile-step-${step}`)?.scrollIntoView({
        behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
        block: "start",
      });
    });
  }
}

function syncMobileDisclosureDefaults() {
  const expanded = !mobileCarouselQuery.matches;
  messageIdeasDisclosure.open = expanded;
  styleOptionsDisclosure.open = expanded;
}

function updateMobilePhotoStepAction() {
  mobilePhotoStepButton.textContent = state.photo ? "Changer la photo" : "Ajouter une photo";
}

function clearShareFallback() {
  fallbackWhatsApp.hidden = true;
  mobileFallbackWhatsApp.hidden = true;
  setStatus("");
}

function cardFilename() {
  return `voeux-2027-${state.templateId}.png`;
}

function updatePhotoDragLayer() {
  if (!state.photo) {
    photoDragLayer.hidden = true;
    previewPhotoHint.textContent = "Tu peux aussi cliquer sur l’aperçu pour choisir ou changer ta photo.";
    return;
  }

  const viewport = getPhotoViewport(state.templateId, state.format);
  const stageBounds = previewStage.getBoundingClientRect();
  const canvasBounds = canvas.getBoundingClientRect();
  const scaleX = canvasBounds.width / canvas.width;
  const scaleY = canvasBounds.height / canvas.height;
  const stageLeft = stageBounds.left + previewStage.clientLeft;
  const stageTop = stageBounds.top + previewStage.clientTop;
  photoDragLayer.hidden = false;
  photoDragLayer.style.left = `${canvasBounds.left - stageLeft + viewport.x * scaleX}px`;
  photoDragLayer.style.top = `${canvasBounds.top - stageTop + viewport.y * scaleY}px`;
  photoDragLayer.style.width = `${viewport.width * scaleX}px`;
  photoDragLayer.style.height = `${viewport.height * scaleY}px`;
  photoDragLayer.style.transform = `rotate(${viewport.rotation}rad)`;
  previewPhotoHint.textContent = "Glisse la photo pour l’ajuster. Les flèches du clavier fonctionnent aussi.";
}

function drawLatestCard() {
  drawCard(canvas, state);
  updatePhotoDragLayer();
  if (!photoDrag) drawVisibleTemplatePreviews();
}

function drawTemplatePreview(previewCanvas) {
  if (!mobileCarouselQuery.matches) return;

  const height = state.format === "story" ? 640 : 450;
  if (previewCanvas.width !== 360 || previewCanvas.height !== height) {
    previewCanvas.width = 360;
    previewCanvas.height = height;
  }
  previewCanvas.classList.toggle("is-story", state.format === "story");
  drawCard(templatePreviewSource, { ...state, templateId: previewCanvas.dataset.templatePreview });
  const context = previewCanvas.getContext("2d");
  context.clearRect(0, 0, previewCanvas.width, previewCanvas.height);
  context.drawImage(templatePreviewSource, 0, 0, previewCanvas.width, previewCanvas.height);
}

function drawVisibleTemplatePreviews() {
  if (!mobileCarouselQuery.matches) return;
  if (!templatePreviewObserver) {
    templatePreviewCanvases.forEach(drawTemplatePreview);
    return;
  }
  visibleTemplatePreviews.forEach(drawTemplatePreview);
}

function centerTemplateChoice(button, behavior = "smooth") {
  if (!mobileCarouselQuery.matches) return;
  const trackBounds = templateGrid.getBoundingClientRect();
  const buttonBounds = button.getBoundingClientRect();
  const buttonLeft = templateGrid.scrollLeft + buttonBounds.left - trackBounds.left;
  const left = buttonLeft - (templateGrid.clientWidth - button.clientWidth) / 2;
  templateGrid.scrollTo({ left, behavior });
}

function getCenteredTemplateChoice() {
  const center = templateGrid.getBoundingClientRect().left + templateGrid.clientWidth / 2;
  return [...document.querySelectorAll(".template-choice")].reduce((closest, button) => {
    const bounds = button.getBoundingClientRect();
    const distance = Math.abs(bounds.left + bounds.width / 2 - center);
    return !closest || distance < closest.distance ? { button, distance } : closest;
  }, null)?.button;
}

function setupTemplateCarousel() {
  if (templatePreviewObserver) templatePreviewCanvases.forEach((preview) => templatePreviewObserver.observe(preview));
  if (mobileCarouselQuery.matches) {
    const selected = document.querySelector(".template-choice.is-selected");
    if (selected) centerTemplateChoice(selected, "auto");
  }

  templateGrid.addEventListener("scroll", () => {
    if (!mobileCarouselQuery.matches) return;
    window.clearTimeout(templateScrollTimer);
    templateScrollTimer = window.setTimeout(() => {
      const centeredChoice = getCenteredTemplateChoice();
      if (centeredChoice && centeredChoice.dataset.template !== state.templateId) {
        selectTemplate(centeredChoice, { centerInCarousel: false });
      }
    }, 120);
  }, { passive: true });

  const refreshCarousel = () => {
    syncMobileDisclosureDefaults();
    if (!mobileCarouselQuery.matches) {
      visibleTemplatePreviews.clear();
      return;
    }
    if (!studio.dataset.mobileStepActive) setMobileEditorStep("modeles", { scroll: false });
    const selected = document.querySelector(".template-choice.is-selected");
    if (selected) centerTemplateChoice(selected, "auto");
    drawVisibleTemplatePreviews();
  };
  if (typeof mobileCarouselQuery.addEventListener === "function") {
    mobileCarouselQuery.addEventListener("change", refreshCarousel);
  } else {
    mobileCarouselQuery.addListener(refreshCarousel);
  }
}

function queueDraw({ animate = false } = {}) {
  if (animate) canvas.classList.add("is-changing");
  if (renderFrame) cancelAnimationFrame(renderFrame);
  renderFrame = requestAnimationFrame(() => {
    drawLatestCard();
    renderFrame = 0;
    if (animate) window.setTimeout(() => canvas.classList.remove("is-changing"), 220);
  });
}

function updateMessageCount() {
  messageCount.textContent = `${messageInput.value.length} / ${messageInput.maxLength}`;
}

function updateMessageSuggestions() {
  const recipient = RECIPIENTS.find((item) => item.id === state.recipient) || RECIPIENTS[0];
  ideasTitle.textContent = `Quelques idées pour ${recipient.suggestionLabel}`;
  messageSuggestions.replaceChildren();

  (MESSAGE_SUGGESTIONS[state.recipient] || MESSAGE_SUGGESTIONS.family).forEach((suggestion) => {
    const button = document.createElement("button");
    const messageText = document.createElement("span");
    const actionText = document.createElement("span");
    button.type = "button";
    button.className = "message-suggestion";
    button.setAttribute("aria-label", `Utiliser ce message : ${suggestion}`);
    messageText.className = "suggestion-copy";
    messageText.textContent = suggestion;
    actionText.className = "suggestion-action";
    actionText.textContent = "Utiliser";
    button.append(messageText, actionText);
    button.addEventListener("click", () => {
      messageInput.value = suggestion.slice(0, Number(messageInput.maxLength));
      state.message = messageInput.value;
      updateMessageCount();
      clearShareFallback();
      queueDraw({ animate: true });
    });
    messageSuggestions.append(button);
  });
}

function selectTemplate(button, { centerInCarousel = true } = {}) {
  state.templateId = button.dataset.template;
  document.querySelectorAll(".template-choice").forEach((choice) => {
    const selected = choice === button;
    choice.classList.toggle("is-selected", selected);
    choice.setAttribute("aria-pressed", String(selected));
  });
  const selectedPreview = button.querySelector("[data-template-preview]");
  if (selectedPreview && mobileCarouselQuery.matches) {
    visibleTemplatePreviews.add(selectedPreview);
    drawTemplatePreview(selectedPreview);
  }
  if (centerInCarousel) centerTemplateChoice(button);
  clearShareFallback();
  queueDraw({ animate: true });
}

function selectRecipient(button) {
  state.recipient = button.dataset.recipient;
  document.querySelectorAll(".recipient-choice").forEach((choice) => {
    const selected = choice === button;
    choice.classList.toggle("is-selected", selected);
    choice.setAttribute("aria-pressed", String(selected));
  });
  updateMessageSuggestions();
  clearShareFallback();
  queueDraw({ animate: true });
}

function selectFormat(button) {
  state.format = button.dataset.format;
  document.querySelectorAll(".format-choice").forEach((choice) => {
    const selected = choice === button;
    choice.classList.toggle("is-selected", selected);
    choice.setAttribute("aria-pressed", String(selected));
  });
  clearShareFallback();
  queueDraw({ animate: true });
}

function selectPhotoFit(button) {
  state.photoFit = button.dataset.photoFit;
  state.photoPan = { x: 0, y: 0 };
  document.querySelectorAll(".photo-fit-choice").forEach((choice) => {
    const selected = choice === button;
    choice.classList.toggle("is-selected", selected);
    choice.setAttribute("aria-pressed", String(selected));
  });
  clearShareFallback();
  queueDraw({ animate: true });
}

function selectDecoration(button) {
  state.decoration = button.dataset.decoration;
  document.querySelectorAll(".decoration-choice").forEach((choice) => {
    const selected = choice === button;
    choice.classList.toggle("is-selected", selected);
    choice.setAttribute("aria-pressed", String(selected));
  });
  clearShareFallback();
  queueDraw({ animate: true });
}

document.querySelectorAll(".template-choice").forEach((button) => {
  button.addEventListener("click", () => selectTemplate(button));
});

document.querySelectorAll("[data-mobile-step-target]").forEach((button) => {
  button.addEventListener("click", () => setMobileEditorStep(button.dataset.mobileStepTarget));
});

document.querySelector('[data-mobile-action="download"]').addEventListener("click", () => downloadButton.click());
document.querySelector('[data-mobile-action="share"]').addEventListener("click", () => shareButton.click());

templateGrid.addEventListener("keydown", (event) => {
  if (!mobileCarouselQuery.matches || !["ArrowLeft", "ArrowRight"].includes(event.key)) return;
  const choices = [...document.querySelectorAll(".template-choice")];
  const currentIndex = choices.indexOf(document.activeElement.closest(".template-choice"));
  const direction = event.key === "ArrowRight" ? 1 : -1;
  const nextChoice = choices[currentIndex + direction];
  if (!nextChoice) return;
  event.preventDefault();
  nextChoice.focus();
  selectTemplate(nextChoice);
});

document.querySelectorAll(".recipient-choice").forEach((button) => {
  button.addEventListener("click", () => selectRecipient(button));
});

document.querySelectorAll(".format-choice").forEach((button) => {
  button.addEventListener("click", () => selectFormat(button));
});

document.querySelectorAll(".photo-fit-choice").forEach((button) => {
  button.addEventListener("click", () => selectPhotoFit(button));
});

document.querySelectorAll(".decoration-choice").forEach((button) => {
  button.addEventListener("click", () => selectDecoration(button));
});

function openPhotoPicker() {
  photoInput.click();
}

function clampPhotoPan(value) {
  return Math.max(-1, Math.min(1, value));
}

photoInput.addEventListener("click", () => {
  photoInput.value = "";
});

adjustPhotoButton.addEventListener("click", () => {
  const open = !studio.classList.contains("mobile-preview-open");
  setMobileDetailedPreview(open);
  if (open) {
    requestAnimationFrame(() => {
      updatePhotoDragLayer();
      previewPanel.scrollIntoView({
        behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
        block: "start",
      });
    });
  }
});

canvas.addEventListener("click", openPhotoPicker);
canvas.addEventListener("keydown", (event) => {
  const directions = {
    ArrowLeft: [-1, 0],
    ArrowRight: [1, 0],
    ArrowUp: [0, -1],
    ArrowDown: [0, 1],
  };
  if (state.photo && directions[event.key]) {
    event.preventDefault();
    const [xDirection, yDirection] = directions[event.key];
    const range = getPhotoPanRange(state.photo, state.templateId, state.format, state.photoFit);
    const step = event.shiftKey ? .24 : .08;
    state.photoPan = {
      x: range.x ? clampPhotoPan(state.photoPan.x + xDirection * step) : state.photoPan.x,
      y: range.y ? clampPhotoPan(state.photoPan.y + yDirection * step) : state.photoPan.y,
    };
    clearShareFallback();
    queueDraw();
    setStatus("Cadrage ajusté.");
    return;
  }
  if (event.key === "Enter" || event.key === " ") {
    event.preventDefault();
    openPhotoPicker();
  }
});

photoDragLayer.addEventListener("pointerdown", (event) => {
  if (!state.photo || event.button !== 0) return;
  const range = getPhotoPanRange(state.photo, state.templateId, state.format, state.photoFit);
  photoDrag = {
    pointerId: event.pointerId,
    startX: event.clientX,
    startY: event.clientY,
    startPan: { ...state.photoPan },
    range,
    moved: false,
  };
  photoDragLayer.setPointerCapture(event.pointerId);
  event.preventDefault();
});

photoDragLayer.addEventListener("pointermove", (event) => {
  if (!photoDrag || photoDrag.pointerId !== event.pointerId) return;
  const canvasBounds = canvas.getBoundingClientRect();
  const deltaX = (event.clientX - photoDrag.startX) * canvas.width / canvasBounds.width;
  const deltaY = (event.clientY - photoDrag.startY) * canvas.height / canvasBounds.height;
  const nextPan = {
    x: photoDrag.range.x ? clampPhotoPan(photoDrag.startPan.x + deltaX / photoDrag.range.x) : photoDrag.startPan.x,
    y: photoDrag.range.y ? clampPhotoPan(photoDrag.startPan.y + deltaY / photoDrag.range.y) : photoDrag.startPan.y,
  };
  if (Math.abs(nextPan.x - photoDrag.startPan.x) < .004 && Math.abs(nextPan.y - photoDrag.startPan.y) < .004) return;
  if (!photoDrag.moved) clearShareFallback();
  photoDrag.moved = true;
  state.photoPan = nextPan;
  queueDraw();
  event.preventDefault();
});

photoDragLayer.addEventListener("pointerup", (event) => {
  if (!photoDrag || photoDrag.pointerId !== event.pointerId) return;
  const didMove = photoDrag.moved;
  photoDrag = null;
  if (didMove) {
    drawVisibleTemplatePreviews();
    setStatus("Cadrage ajusté.");
  }
  else openPhotoPicker();
});

photoDragLayer.addEventListener("pointercancel", () => {
  photoDrag = null;
  drawVisibleTemplatePreviews();
});

window.addEventListener("resize", updatePhotoDragLayer);

recipientNameInput.addEventListener("input", () => {
  state.recipientName = recipientNameInput.value;
  clearShareFallback();
  queueDraw({ animate: true });
});

photoInput.addEventListener("change", async () => {
  const file = photoInput.files?.[0];
  if (!file) return;
  const requestId = ++photoRequest;
  if (!file.type.startsWith("image/")) {
    setStatus("Choisis un fichier image pour ta carte.");
    setPhotoStatus("Choisis un fichier image pour ta carte.");
    photoInput.value = "";
    return;
  }
  if (file.size > 20 * 1024 * 1024) {
    setStatus("Cette image dépasse 20 Mo. Choisis un fichier plus léger.");
    setPhotoStatus("Cette image dépasse 20 Mo. Choisis un fichier plus léger.");
    photoInput.value = "";
    return;
  }

  setStatus("La photo se charge dans l’aperçu…");
  setPhotoStatus("Photo en cours de chargement…");
  try {
    const photo = await loadPhotoFile(file);
    if (requestId !== photoRequest) {
      releasePhoto(photo);
      return;
    }
    releasePhoto(state.photo);
    state.photo = photo;
    updateMobilePhotoStepAction();
    state.photoPan = { x: 0, y: 0 };
    uploadLabel.textContent = file.name.length > 23 ? `${file.name.slice(0, 20)}…` : file.name;
    clearPhotoButton.hidden = false;
    adjustPhotoButton.hidden = false;
    mobilePhotoTools.hidden = false;
    setMobileDetailedPreview(false);
    fallbackWhatsApp.hidden = true;
    mobileFallbackWhatsApp.hidden = true;
    setStatus("Photo ajoutée. Tu peux encore changer de modèle.");
    setPhotoStatus("Photo ajoutée. Compare les modèles juste après.");
    queueDraw({ animate: true });
    if (mobileCarouselQuery.matches) setMobileEditorStep("modeles");
  } catch {
    if (requestId !== photoRequest) return;
    photoInput.value = "";
    setStatus("Cette image n’a pas pu être ouverte. Essaie un autre fichier image.");
    setPhotoStatus("Cette image n’a pas pu être ouverte. Essaie un autre fichier.");
  }
});

clearPhotoButton.addEventListener("click", () => {
  photoRequest += 1;
  releasePhoto(state.photo);
  state.photo = null;
  updateMobilePhotoStepAction();
  state.photoPan = { x: 0, y: 0 };
  photoInput.value = "";
  uploadLabel.textContent = "Choisir une photo";
  clearPhotoButton.hidden = true;
  adjustPhotoButton.hidden = true;
  mobilePhotoTools.hidden = true;
  setMobileDetailedPreview(false);
  if (mobileCarouselQuery.matches) setMobileEditorStep("photo");
  setPhotoStatus("La photo a été retirée.");
  clearShareFallback();
  setStatus("La photo a été retirée de ta carte.");
  queueDraw();
});

messageInput.addEventListener("input", () => {
  state.message = messageInput.value;
  updateMessageCount();
  fallbackWhatsApp.hidden = true;
  mobileFallbackWhatsApp.hidden = true;
  setStatus("");
  queueDraw();
});

signatureInput.addEventListener("input", () => {
  state.signature = signatureInput.value;
  fallbackWhatsApp.hidden = true;
  mobileFallbackWhatsApp.hidden = true;
  setStatus("");
  queueDraw();
});

downloadButton.addEventListener("click", () => {
  downloadButton.disabled = true;
  try {
    drawLatestCard();
    downloadCard(canvas, cardFilename());
    setStatus("Ton image PNG est téléchargée.");
  } catch {
    setStatus("Le PNG n’a pas pu être créé. Réessaie avec une autre photo.");
  } finally {
    downloadButton.disabled = false;
  }
});

shareButton.addEventListener("click", async () => {
  shareButton.disabled = true;
  fallbackWhatsApp.hidden = true;
  mobileFallbackWhatsApp.hidden = true;
  let whatsappWindow = null;

  const finishWhatsAppFallback = () => {
    prepareWhatsAppLink(fallbackWhatsApp, "Je t’envoie ma carte de vœux 2027 !");
    prepareWhatsAppLink(mobileFallbackWhatsApp, "Je t’envoie ma carte de vœux 2027 !");
    if (whatsappWindow && !whatsappWindow.closed) {
      whatsappWindow.location.href = fallbackWhatsApp.href;
      setStatus("La carte est téléchargée. Ajoute le PNG au message WhatsApp ouvert.");
    } else {
      setStatus("La carte est téléchargée. Ouvre WhatsApp et ajoute le PNG à ton message.");
    }
  };

  try {
    if (!supportsFileSharing()) {
      whatsappWindow = window.open("about:blank", "_blank");
      if (whatsappWindow) whatsappWindow.opener = null;
    }
    drawLatestCard();
    const result = await shareCard(canvas, {
      filename: cardFilename(),
      title: "Ma carte de vœux 2027",
      text: "Une carte faite pour toi.",
    });
    if (result === "shared") {
      if (whatsappWindow && !whatsappWindow.closed) whatsappWindow.close();
      setStatus("Le partage de ta carte est terminé.");
    } else {
      finishWhatsAppFallback();
    }
  } catch (error) {
    if (error.name === "AbortError") {
      if (whatsappWindow && !whatsappWindow.closed) whatsappWindow.close();
      setStatus("Partage annulé. Ta carte est toujours prête.");
    } else {
      try {
        if (!whatsappWindow) {
          whatsappWindow = window.open("about:blank", "_blank");
          if (whatsappWindow) whatsappWindow.opener = null;
        }
        downloadCard(canvas, cardFilename());
        finishWhatsAppFallback();
      } catch {
        if (whatsappWindow && !whatsappWindow.closed) whatsappWindow.close();
        setStatus("La carte n’a pas pu être préparée. Réessaie avec une autre photo.");
      }
    }
  } finally {
    shareButton.disabled = false;
  }
});

updateMessageCount();
updateMessageSuggestions();
syncMobileDisclosureDefaults();
updateMobilePhotoStepAction();
if (mobileCarouselQuery.matches) setMobileEditorStep("modeles", { scroll: false });
setupTemplateCarousel();
drawLatestCard();
document.fonts.ready.then(drawLatestCard);
