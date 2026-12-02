import DOMPurify from "dompurify"
import { Marked } from "marked"

export function renderMarkdown(text, { citationCount = 0 } = {}) {
  const marked = new Marked({
    gfm: true,
    extensions: [{
      name: "resultCitation",
      level: "inline",
      start(source) {
        return source.match(/\[\d+\]/)?.index
      },
      tokenizer(source) {
        const match = source.match(/^\[(\d+)\]/)
        if (!match) return

        const number = Number(match[1])
        if (number < 1 || number > citationCount) return
        return { type: "resultCitation", raw: match[0], number }
      },
      renderer(token) {
        return `<a href="#result-${token.number}" class="cite" aria-label="Result ${token.number}">${token.number}</a>`
      }
    }]
  })

  return DOMPurify.sanitize(marked.parse(text), { RETURN_DOM_FRAGMENT: true })
}