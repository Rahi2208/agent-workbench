import { Check, Image, Upload, X } from "lucide-react";
import { useEffect, useId, useRef, useState, type ChangeEvent } from "react";

const presets = [
  { id: "default", label: "Default" },
  { id: "sky", label: "Sky" },
  { id: "gallery", label: "Cut paper" },
  { id: "coast", label: "Riviera" },
  { id: "night", label: "Midnight" },
  { id: "aurora", label: "Aurora" },
] as const;
type Wallpaper = (typeof presets)[number]["id"] | "custom";
const preferenceKey = "hustl-studio-wallpaper";
const imageTypes = ["image/png", "image/jpeg", "image/webp"];
const maxImageBytes = 12 * 1024 * 1024;
const imageStore = "images";
const imageKey = "custom";

function openImages(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open("hustl-studio-wallpapers", 1);
    request.onupgradeneeded = () => request.result.createObjectStore(imageStore);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function loadImage(): Promise<Blob | undefined> {
  const db = await openImages();
  try {
    return await new Promise((resolve, reject) => {
      const request = db.transaction(imageStore).objectStore(imageStore).get(imageKey);
      request.onsuccess = () =>
        resolve(request.result instanceof Blob ? request.result : undefined);
      request.onerror = () => reject(request.error);
    });
  } finally {
    db.close();
  }
}

async function saveImage(file: Blob) {
  const db = await openImages();
  try {
    await new Promise<void>((resolve, reject) => {
      const transaction = db.transaction(imageStore, "readwrite");
      transaction.oncomplete = () => resolve();
      transaction.onabort = () => reject(transaction.error);
      transaction.objectStore(imageStore).put(file, imageKey);
    });
  } finally {
    db.close();
  }
}

function persistChoice(value: Wallpaper) {
  try {
    localStorage.setItem(preferenceKey, value);
    return true;
  } catch {
    return false;
  }
}

export function useStudioWallpaper() {
  const [choice, setChoice] = useState<Wallpaper>(() => {
    try {
      const saved = localStorage.getItem(preferenceKey);
      return saved === "custom" ? saved : (presets.find(({ id }) => id === saved)?.id ?? "default");
    } catch {
      return "default";
    }
  });
  const [customImage, setCustomImage] = useState<{ blob: Blob; persisted: boolean }>();
  const [customURL, setCustomURL] = useState<string>();

  useEffect(() => {
    let active = true;
    void loadImage()
      .then((saved) => {
        if (active && saved)
          setCustomImage((current) => current ?? { blob: saved, persisted: true });
      })
      .catch(() => {
        // The default wallpaper is available when browser storage is unavailable.
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!customImage) return;
    const url = URL.createObjectURL(customImage.blob);
    setCustomURL(url);
    return () => URL.revokeObjectURL(url);
  }, [customImage]);

  function select(next: Wallpaper) {
    setChoice(next);
    return (next !== "custom" || customImage?.persisted === true) && persistChoice(next);
  }

  async function upload(file: File) {
    if (!imageTypes.includes(file.type) || file.size > maxImageBytes) {
      throw new Error("Choose a PNG, JPEG, or WebP image up to 12 MB.");
    }
    const testURL = URL.createObjectURL(file);
    try {
      const image = new window.Image();
      image.src = testURL;
      await image.decode();
    } catch {
      throw new Error("Could not read that image.");
    } finally {
      URL.revokeObjectURL(testURL);
    }

    let persisted = false;
    try {
      await saveImage(file);
      persisted = true;
    } catch {
      // The image can still be applied until the workspace is closed.
    }
    setCustomImage({ blob: file, persisted });
    setChoice("custom");
    return persisted && persistChoice("custom");
  }

  return {
    wallpaper: choice === "custom" && !customURL ? "default" : choice,
    customURL,
    select,
    upload,
  };
}

export function StudioWallpaperPicker({
  wallpaper,
  customURL,
  select,
  upload,
}: ReturnType<typeof useStudioWallpaper>) {
  const dialog = useRef<HTMLDialogElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const titleID = useId();
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const options = customURL
    ? [...presets, { id: "custom", label: "My wallpaper" } as const]
    : presets;

  async function chooseImage(event: ChangeEvent<HTMLInputElement>) {
    const file = event.currentTarget.files?.[0];
    event.currentTarget.value = "";
    if (!file || uploading) return;
    setUploading(true);
    setMessage("");
    setError("");
    try {
      if (await upload(file)) {
        dialog.current?.close();
      } else {
        setMessage("Wallpaper saved for this session only.");
      }
    } catch (error) {
      setError(error instanceof Error ? error.message : "Could not read that image.");
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="hs-wallpaper-tool">
      <button
        type="button"
        className="hs-studio-tool"
        aria-label="Choose wallpaper"
        title="Choose wallpaper"
        onClick={() => dialog.current?.showModal()}
      >
        <Image size={20} aria-hidden="true" />
      </button>
      <dialog
        ref={dialog}
        className="hs-studio-dialog hs-wallpaper-dialog"
        aria-labelledby={titleID}
      >
        <header>
          <h2 id={titleID}>Wallpaper</h2>
          <button
            type="button"
            aria-label="Close wallpaper picker"
            onClick={() => dialog.current?.close()}
          >
            <X size={20} aria-hidden="true" />
          </button>
        </header>
        <div className="hs-wallpaper-options">
          {options.map(({ id, label }) => (
            <button
              type="button"
              key={id}
              className="hs-wallpaper-option"
              aria-pressed={id === wallpaper}
              disabled={uploading}
              onClick={() => {
                setError("");
                if (select(id)) {
                  setMessage("");
                  dialog.current?.close();
                } else {
                  setMessage("Wallpaper saved for this session only.");
                }
              }}
            >
              <span className="hs-wallpaper-preview" data-wallpaper={id} aria-hidden="true" />
              <span className="hs-wallpaper-label">
                {label}
                {id === wallpaper && <Check size={17} aria-hidden="true" />}
              </span>
            </button>
          ))}
        </div>
        <div className="hs-pane-actions">
          <input
            ref={fileInput}
            type="file"
            hidden
            accept={imageTypes.join(",")}
            onChange={(event) => void chooseImage(event)}
          />
          <button
            type="button"
            className="hs-action hs-action-secondary hs-wallpaper-upload"
            disabled={uploading}
            onClick={() => fileInput.current?.click()}
          >
            <Upload size={17} aria-hidden="true" />
            {uploading ? "Saving image…" : "Upload image"}
          </button>
        </div>
        {message && <p role="status">{message}</p>}
        {error && <p role="alert">{error}</p>}
      </dialog>
    </div>
  );
}
