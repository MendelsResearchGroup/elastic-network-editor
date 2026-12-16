// An absolute URL keeps Vite from adding ?import to the static worker runtime.
export function lammpsClientUrl(base: string, page: string) {
  return new URL(base + "lammps-runtime/client.js", page).href;
}
