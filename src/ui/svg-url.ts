const urls = new Map<string, string>()

/** Endereço de um desenho em SVG. Cada um é feito uma vez e reaproveitado em toda a tela. */
export function svgSrc(key: string, draw: () => string): string {
  let url = urls.get(key)
  if (!url) {
    url = `data:image/svg+xml,${encodeURIComponent(draw())}`
    urls.set(key, url)
  }
  return url
}

export const svgUrl = (key: string, draw: () => string) => `url("${svgSrc(key, draw)}")`
