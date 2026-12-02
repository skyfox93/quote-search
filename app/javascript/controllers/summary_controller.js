import { Controller } from "@hotwired/stimulus"
import { renderMarkdown } from "markdown"

// Streams the AI summary of a search into the page as it's written.
export default class extends Controller {
  static targets = ["output"]
  static values = { url: String, count: Number }

  connect() {
    this.abort = new AbortController()
    this.onCitationClick = (event) => {
      const citation = event.target.closest?.("a.cite")
      const number = citation?.getAttribute("href")?.match(/^#result-(\d+)$/)?.[1]
      if (!number) return

      const target = document.getElementById(`result-${number}`)
      if (!target) return
      event.preventDefault()
      target.scrollIntoView({ behavior: "smooth", block: "start" })
      target.classList.remove("is-flashing")
      void target.offsetWidth
      target.classList.add("is-flashing")
    }
    this.outputTarget.addEventListener("click", this.onCitationClick)
    this.load()
  }

  disconnect() {
    this.abort.abort()
    this.outputTarget.removeEventListener("click", this.onCitationClick)
  }

  async load() {
    let text = ""
    try {
      const response = await fetch(this.urlValue, {
        headers: { Accept: "text/plain" },
        signal: this.abort.signal
      })
      if (response.status === 204) return this.element.remove()
      if (!response.ok || !response.body) throw new Error(`HTTP ${response.status}`)

      const reader = response.body.getReader()
      const decoder = new TextDecoder()
      this.element.classList.add("is-streaming")
      for (;;) {
        const { done, value } = await reader.read()
        if (done) break
        text += decoder.decode(value, { stream: true })
        this.render(text)
      }
      text += decoder.decode()
      if (!text.trim()) throw new Error("empty answer")
      this.render(text)
    } catch (error) {
      if (error.name === "AbortError") return
      this.fail(text)
    } finally {
      this.element.classList.remove("is-streaming")
      this.outputTarget.setAttribute("aria-busy", "false")
    }
  }

  render(text) {
    let content
    try {
      content = renderMarkdown(text, { citationCount: this.countValue })
    } catch (error) {
      console.error("Markdown rendering failed; showing plain text", error)
      content = this.plainText(text)
    }
    this.outputTarget.replaceChildren(content)
  }

  // Fallback when markdown parsing fails: one <p> per blank-line-separated block,
  // set via textContent so nothing is interpreted as HTML.
  plainText(text) {
    const fragment = document.createDocumentFragment()
    for (const block of text.split(/\n\s*\n/)) {
      if (!block.trim()) continue
      const paragraph = document.createElement("p")
      paragraph.textContent = block.trim()
      fragment.append(paragraph)
    }
    return fragment
  }

  fail(partial) {
    if (partial.trim()) return this.render(partial)
    const message = document.createElement("p")
    message.className = "ai-answer__error"
    message.textContent = "The AI summary isn't available right now, but the matching scenes are below."
    this.outputTarget.replaceChildren(message)
  }
}
