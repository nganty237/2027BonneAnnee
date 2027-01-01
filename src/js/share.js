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

export async function shareCard(canvas, { filename, title, text }) {
  const blob = canvasToPng(canvas);
  const file = new File([blob], filename, { type: "image/png" });

  if (navigator.share && navigator.canShare?.({ files: [file] })) {
    const result = navigator.share({ files: [file], title, text });
    await result;
    return "shared";
  }

  saveBlob(blob, filename);
  return "downloaded";
}

export function prepareWhatsAppLink(anchor, text) {
  anchor.href = `https://wa.me/?text=${encodeURIComponent(text)}`;
  anchor.hidden = false;
}
