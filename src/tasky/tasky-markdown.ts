import DOMPurify from 'dompurify';
import hljs from 'highlight.js/lib/core';
import bash from 'highlight.js/lib/languages/bash';
import c from 'highlight.js/lib/languages/c';
import cpp from 'highlight.js/lib/languages/cpp';
import css from 'highlight.js/lib/languages/css';
import java from 'highlight.js/lib/languages/java';
import javascript from 'highlight.js/lib/languages/javascript';
import json from 'highlight.js/lib/languages/json';
import python from 'highlight.js/lib/languages/python';
import sql from 'highlight.js/lib/languages/sql';
import typescript from 'highlight.js/lib/languages/typescript';
import xml from 'highlight.js/lib/languages/xml';
import katex from 'katex';
import 'katex/dist/katex.min.css';
import { Marked } from 'marked';

hljs.registerLanguage('cpp', cpp);
hljs.registerLanguage('c++', cpp);
hljs.registerLanguage('cc', cpp);
hljs.registerLanguage('c', c);
hljs.registerLanguage('python', python);
hljs.registerLanguage('py', python);
hljs.registerLanguage('javascript', javascript);
hljs.registerLanguage('js', javascript);
hljs.registerLanguage('jsx', javascript);
hljs.registerLanguage('typescript', typescript);
hljs.registerLanguage('ts', typescript);
hljs.registerLanguage('tsx', typescript);
hljs.registerLanguage('java', java);
hljs.registerLanguage('sql', sql);
hljs.registerLanguage('bash', bash);
hljs.registerLanguage('sh', bash);
hljs.registerLanguage('json', json);
hljs.registerLanguage('xml', xml);
hljs.registerLanguage('html', xml);
hljs.registerLanguage('css', css);

const markedInstance = new Marked({
  gfm: true,
  breaks: true,
});

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function renderHighlightedCodeBlock(code: string, rawLang: string, isStreaming: boolean): string {
  const lang = (rawLang || '').trim().toLowerCase();
  let highlighted = '';
  let resolvedLang = lang || 'text';

  if (isStreaming && code.length > 4000) {
    highlighted = escapeHtml(code);
  } else if (lang && hljs.getLanguage(lang)) {
    try {
      highlighted = hljs.highlight(code, { language: lang, ignoreIllegals: true }).value;
    } catch {
      highlighted = escapeHtml(code);
    }
  } else {
    highlighted = escapeHtml(code);
  }

  return `<div class="tasky-code-block"><div class="tasky-code-head"><span class="tasky-code-lang"><i class="tasky-code-dot" aria-hidden="true"></i>${escapeHtml(resolvedLang)}</span><button type="button" class="tasky-code-copy" onclick="window.copyTaskyCodeBlock?.(this)">Copy code</button></div><pre><code class="hljs language-${escapeHtml(resolvedLang)}">${highlighted}</code></pre></div>`;
}

function renderMathExpression(expr: string, displayMode: boolean): string {
  const cleaned = expr.trim();
  if (!cleaned) return '';
  try {
    const rendered = katex.renderToString(cleaned, {
      displayMode,
      throwOnError: false,
      strict: false,
      trust: false,
      output: 'html',
    });
    return displayMode
      ? `<div class="tasky-math-display">${rendered}</div>`
      : `<span class="tasky-math-inline">${rendered}</span>`;
  } catch {
    return displayMode
      ? `<div class="tasky-math-fallback"><code>${escapeHtml(cleaned)}</code></div>`
      : `<code>${escapeHtml(cleaned)}</code>`;
  }
}

function stripTrailingIncompleteMath(text: string): string {
  // Prevent half-typed \[ ... or $$ ... or \( ... or \begin{...} from rendering broken raw LaTeX while streaming
  const patterns = [
    /\\begin\{(equation\*?|align\*?|gather\*?)\}[\s\S]*$/,
    /\\\[[^\]]*$/,
    /\$\$[^$]*$/,
    /\\\([^)]*$/,
  ];
  let out = text;
  for (const re of patterns) {
    if (re.test(out)) {
      out = out.replace(re, '<span class="tasky-math-pending">…</span>');
      break;
    }
  }
  return out;
}

export function renderTaskyMarkdown(rawInput: string, opts?: { streaming?: boolean }): string {
  const isStreaming = Boolean(opts?.streaming);
  let text = String(rawInput ?? '').replace(/\r\n/g, '\n');

  const codeBlocks: string[] = [];
  const inlineCodes: string[] = [];
  const mathTokens: Array<{ expr: string; display: boolean }> = [];

  // 1. Extract complete fenced code blocks first
  text = text.replace(/```([a-zA-Z0-9_+#.-]*)[ \t]*\n([\s\S]*?)```/g, (_m, lang, code) => {
    const idx = codeBlocks.length;
    codeBlocks.push(renderHighlightedCodeBlock(String(code).replace(/\n$/, ''), String(lang), isStreaming));
    return `\n\n@@TASKY_CODE_${idx}@@\n\n`;
  });

  // 1b. Handle unclosed trailing fenced code block during streaming
  if (isStreaming) {
    const openFence = text.match(/```([a-zA-Z0-9_+#.-]*)[ \t]*\n([\s\S]*)$/);
    if (openFence) {
      const idx = codeBlocks.length;
      codeBlocks.push(renderHighlightedCodeBlock(String(openFence[2]), String(openFence[1]), true));
      text = `${text.slice(0, openFence.index)}\n\n@@TASKY_CODE_${idx}@@\n\n`;
    }
  }

  // 2. Extract inline code spans so `$` or `\(` inside backticks is never parsed as math
  text = text.replace(/`([^`\n]+)`/g, (_m, code) => {
    const idx = inlineCodes.length;
    inlineCodes.push(`<code>${escapeHtml(String(code))}</code>`);
    return `@@TASKY_ICODE_${idx}@@`;
  });

  // 3. During streaming, hide incomplete trailing math delimiters until closed
  if (isStreaming) {
    text = stripTrailingIncompleteMath(text);
  }

  // 4. Extract display math \[ ... \], $$ ... $$, and top-level LaTeX environments BEFORE Markdown runs
  text = text.replace(/\\\[([\s\S]+?)\\\]/g, (_m, expr) => {
    const idx = mathTokens.length;
    mathTokens.push({ expr: String(expr), display: true });
    return `\n\n@@TASKY_MATH_${idx}@@\n\n`;
  });

  text = text.replace(/\$\$([\s\S]+?)\$\$/g, (_m, expr) => {
    const idx = mathTokens.length;
    mathTokens.push({ expr: String(expr), display: true });
    return `\n\n@@TASKY_MATH_${idx}@@\n\n`;
  });

  text = text.replace(
    /(\\begin\{(equation\*?|align\*?|gather\*?)\}[\s\S]+?\\end\{\2\})/g,
    (_m, expr) => {
      const idx = mathTokens.length;
      mathTokens.push({ expr: String(expr), display: true });
      return `\n\n@@TASKY_MATH_${idx}@@\n\n`;
    }
  );

  // 5. Extract inline math \( ... \) and $ ... $
  text = text.replace(/\\\(([\s\S]+?)\\\)/g, (_m, expr) => {
    const idx = mathTokens.length;
    mathTokens.push({ expr: String(expr), display: false });
    return `@@TASKY_MATH_${idx}@@`;
  });

  text = text.replace(/(^|[^\\$])\$([^\s$][^$\n]*?[^\s$\\]|[^\s$\\])\$/g, (_m, lead, expr) => {
    const idx = mathTokens.length;
    mathTokens.push({ expr: String(expr), display: false });
    return `${String(lead)}@@TASKY_MATH_${idx}@@`;
  });

  // 6. Parse Markdown via marked
  let html = String(markedInstance.parse(text) || '');

  // 7. Sanitize Markdown HTML via DOMPurify and enforce safe external links
  html = DOMPurify.sanitize(html, {
    USE_PROFILES: { html: true },
    ADD_ATTR: ['target', 'rel'],
  });
  html = html.replace(/<a\s+([^>]*href=["'](?:https?:\/\/|\/|#)[^"']*["'][^>]*)>/gi, (m, attrs) => {
    if (/rel=/i.test(attrs)) return m;
    return `<a ${attrs} target="_blank" rel="noopener noreferrer">`;
  });

  // 8. Restore rendered KaTeX equations, inline code, and highlighted code blocks
  html = html.replace(/<p>\s*(@@TASKY_(?:MATH|CODE)_\d+@@)\s*<\/p>/g, '$1');
  html = html.replace(/@@TASKY_MATH_(\d+)@@/g, (_m, i) => {
    const item = mathTokens[Number(i)];
    return item ? renderMathExpression(item.expr, item.display) : '';
  });
  html = html.replace(/@@TASKY_ICODE_(\d+)@@/g, (_m, i) => inlineCodes[Number(i)] || '');
  html = html.replace(/@@TASKY_CODE_(\d+)@@/g, (_m, i) => codeBlocks[Number(i)] || '');

  return html;
}

export function copyTaskyCodeBlock(btn: HTMLElement | null): void {
  const block = btn?.closest('.tasky-code-block');
  const codeText = block?.querySelector('pre code')?.textContent || '';
  if (!codeText) return;

  const markCopied = () => {
    if (!btn) return;
    const prev = btn.dataset.origLabel || btn.textContent || 'Copy code';
    btn.dataset.origLabel = prev;
    btn.classList.add('is-copied');
    btn.textContent = 'Copied ✓';
    window.setTimeout(() => {
      if (btn) {
        btn.classList.remove('is-copied');
        btn.textContent = btn.dataset.origLabel || 'Copy code';
      }
    }, 1500);
  };

  if (navigator.clipboard?.writeText) {
    void navigator.clipboard.writeText(codeText).then(markCopied).catch(() => {
      const ta = document.createElement('textarea');
      ta.value = codeText;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      try {
        if (document.execCommand('copy')) markCopied();
      } catch {}
      ta.remove();
    });
  }
}

declare global {
  interface Window {
    renderTaskyMarkdown?: typeof renderTaskyMarkdown;
    copyTaskyCodeBlock?: typeof copyTaskyCodeBlock;
  }
}

if (typeof window !== 'undefined') {
  window.renderTaskyMarkdown = renderTaskyMarkdown;
  window.copyTaskyCodeBlock = copyTaskyCodeBlock;
}
