import type Quill from "quill";

/** Values ngx-quill 26 treats as an empty editor (``QuillEditorBase.isEmptyValue``). */
const EMPTY_EDITOR_HTML = ["<p></p>", "<div></div>", "<p><br></p>", "<div><br></div>"];

/**
 * Value getter for ``quill-editor`` (``[valueGetter]``) that keeps the HTML stored by
 * Quill 1.
 *
 * ngx-quill 26 reads the value with ``quill.getSemanticHTML()``. In Quill 2.0.3 that
 * method writes every space as ``&nbsp;`` and an empty line as ``<p></p>``, where Quill 1
 * wrote a plain space and ``<p><br></p>``. ``quill.root.innerHTML`` is not an option:
 * in Quill 2 it holds internal list markup (``<ol><li data-list="bullet">``).
 *
 * An empty editor returns ``null``, as ngx-quill's default getter does (its
 * ``defaultEmptyValue``). Only the ``html`` format is supported.
 *
 * @param quill Quill instance of the editor.
 * @returns The editor HTML, or ``null`` when the editor is empty.
 */
export function quillHtmlValueGetter(quill: Quill): string | null {
  const html = quill.getSemanticHTML();
  if (EMPTY_EDITOR_HTML.includes(html)) {
    return null;
  }
  return html.replace(/&nbsp;/g, " ").replace(/<p><\/p>/g, "<p><br></p>");
}
