export const TEMPLATE_PATH = 'templates/covid-2020/template.pdf'

export const loadTemplateBytes = async (path: string = TEMPLATE_PATH): Promise<ArrayBuffer> => {
  const url = `${import.meta.env?.BASE_URL ?? '/'}${path}`
  const res = await fetch(url)

  if (!res.ok) {
    throw new Error(`Não foi possível carregar o modelo do PDF (${res.status})`)
  }

  return res.arrayBuffer()
}
