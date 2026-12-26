/** What people may attach to a story. Shared by the form and the server. */
export const MAX_FILES = 3;
export const MAX_MB = 20;
export const FILE_TYPES: Record<string, string> = {
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  heic: "image/heic",
  pdf: "application/pdf",
  doc: "application/msword",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  txt: "text/plain",
  mp3: "audio/mpeg",
  m4a: "audio/mp4",
};
export const ACCEPT = Object.keys(FILE_TYPES).map((e) => `.${e}`).join(",");
export const extOf = (name: string) => name.toLowerCase().match(/\.([a-z0-9]+)$/)?.[1] ?? "";

/** The reason a set of files cannot be sent, or null when it is fine. */
export function fileProblem(files: { name: string; size: number }[]): string | null {
  if (files.length > MAX_FILES) return `Please attach no more than ${MAX_FILES} files.`;
  for (const f of files) {
    if (!FILE_TYPES[extOf(f.name)]) return `${f.name} is not a type I can receive. Use a photo, PDF, Word document, text file or audio recording.`;
    if (!(f.size > 0)) return `${f.name} is empty.`;
    if (f.size > MAX_MB * 1024 * 1024) return `${f.name} is larger than ${MAX_MB} MB. Send a link to it instead.`;
  }
  return null;
}
