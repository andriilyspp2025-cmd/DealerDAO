const prefix = import.meta.env.BASE_URL.replace(/\/$/, '');

export function sitePath(path: string) {
  return path.startsWith('/') && !path.startsWith('//') ? prefix + path : path;
}
