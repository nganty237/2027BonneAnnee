function canvasToPng(canvas) {
  const encoded = canvas.toDataURL("image/png").split(",")[1];
  const binary = atob(encoded);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }
  return new Blob([bytes], { type: "image/png" });
}

function saveBlob(blob, filename) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 10000);
}

export function downloadCard(canvas, filename) {
  saveBlob(canvasToPng(canvas), filename);
}

export function supportsFileSharing() {
  if (typeof File !== "function" || !navigator.share || !navigator.canShare) return false;
  try {
    const sample = new File([new Blob(["card"])], "voeux-2027.png", { type: "image/png" });
    return navigator.canShare({ files: [sample] });
  } catch {
    return false;
  }
}

export async function shareCard(canvas, { filename, title, text }) {
  const blob = canvasToPng(canvas);

  if (typeof File === "function" && navigator.share && navigator.canShare) {
    const file = new File([blob], filename, { type: "image/png" });
    if (navigator.canShare({ files: [file] })) {
      await navigator.share({ files: [file], title, text });
      return "shared";
    }
  }

  saveBlob(blob, filename);
  return "downloaded";
}

export function prepareWhatsAppLink(anchor, text) {
  anchor.href = `https://wa.me/?text=${encodeURIComponent(text)}`;
  anchor.hidden = false;
}
