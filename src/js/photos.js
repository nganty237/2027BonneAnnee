function decodeWithImageElement(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const image = new Image();

    image.onload = () => {
      URL.revokeObjectURL(url);
      resolve(image);
    };

    image.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Photo non reconnue"));
    };

    image.src = url;
  });
}

export async function loadPhotoFile(file) {
  if (typeof createImageBitmap === "function") return createImageBitmap(file);
  return decodeWithImageElement(file);
}

export function releasePhoto(photo) {
  photo?.close?.();
}
