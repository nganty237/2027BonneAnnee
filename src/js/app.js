import { CARD_TEMPLATES, DEFAULT_MESSAGE, DEFAULT_SIGNATURE } from "./templates.js";
import { drawCard } from "./card-renderer.js";
import { loadPhotoFile, releasePhoto } from "./photos.js";
import { downloadCard, prepareWhatsAppLink, shareCard, supportsFileSharing } from "./share.js";

const canvas = document.querySelector("#card-canvas");
const photoInput = document.querySelector("#photo-input");
const uploadLabel = document.querySelector("#upload-label");
const clearPhotoButton = document.querySelector("#clear-photo");
const messageInput = document.querySelector("#message-input");
const signatureInput = document.querySelector("#signature-input");
const messageCount = document.querySelector("#message-count");
const statusMessage = document.querySelector("#status-message");
const fallbackWhatsApp = document.querySelector("#fallback-whatsapp");
const downloadButton = document.querySelector("#download-button");
const shareButton = document.querySelector("#share-button");

const state = {
  templateId: "nouveau-jour",
  format: "portrait",
  photo: null,
  message: DEFAULT_MESSAGE,
  signature: DEFAULT_SIGNATURE,
};

let renderFrame = 0;
let photoRequest = 0;

function setStatus(message) {
  statusMessage.textContent = message;
}

function clearShareFallback() {
  fallbackWhatsApp.hidden = true;
  setStatus("");
}

function cardFilename() {
  return `voeux-2027-${state.templateId}.png`;
}

function drawLatestCard() {
  drawCard(canvas, state);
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

function selectTemplate(button) {
  state.templateId = button.dataset.template;
  document.querySelectorAll(".template-choice").forEach((choice) => {
    const selected = choice === button;
    choice.classList.toggle("is-selected", selected);
    choice.setAttribute("aria-pressed", String(selected));
  });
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

document.querySelectorAll(".template-choice").forEach((button) => {
  button.addEventListener("click", () => selectTemplate(button));
});

document.querySelectorAll(".format-choice").forEach((button) => {
  button.addEventListener("click", () => selectFormat(button));
});

photoInput.addEventListener("change", async () => {
  const file = photoInput.files?.[0];
  if (!file) return;
  const requestId = ++photoRequest;
  if (!file.type.startsWith("image/")) {
    setStatus("Choisis un fichier image pour ta carte.");
    photoInput.value = "";
    return;
  }
  if (file.size > 20 * 1024 * 1024) {
    setStatus("Cette image dépasse 20 Mo. Choisis un fichier plus léger.");
    photoInput.value = "";
    return;
  }

  setStatus("La photo se charge dans l’aperçu…");
  try {
    const photo = await loadPhotoFile(file);
    if (requestId !== photoRequest) {
      releasePhoto(photo);
      return;
    }
    releasePhoto(state.photo);
    state.photo = photo;
    uploadLabel.textContent = file.name.length > 23 ? `${file.name.slice(0, 20)}…` : file.name;
    clearPhotoButton.hidden = false;
    fallbackWhatsApp.hidden = true;
    setStatus("Photo ajoutée. Tu peux encore changer de modèle.");
    queueDraw({ animate: true });
  } catch {
    if (requestId !== photoRequest) return;
    photoInput.value = "";
    setStatus("Cette image n’a pas pu être ouverte. Essaie un autre fichier image.");
  }
});

clearPhotoButton.addEventListener("click", () => {
  photoRequest += 1;
  releasePhoto(state.photo);
  state.photo = null;
  photoInput.value = "";
  uploadLabel.textContent = "Choisir une photo";
  clearPhotoButton.hidden = true;
  clearShareFallback();
  setStatus("La photo a été retirée de ta carte.");
  queueDraw();
});

messageInput.addEventListener("input", () => {
  state.message = messageInput.value;
  updateMessageCount();
  fallbackWhatsApp.hidden = true;
  setStatus("");
  queueDraw();
});

signatureInput.addEventListener("input", () => {
  state.signature = signatureInput.value;
  fallbackWhatsApp.hidden = true;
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
  let whatsappWindow = null;

  const finishWhatsAppFallback = () => {
    prepareWhatsAppLink(fallbackWhatsApp, "Je t’envoie ma carte de vœux 2027 !");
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

document.fonts.ready.then(() => {
  updateMessageCount();
  drawLatestCard();
});
