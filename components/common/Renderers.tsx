
import React, { useState, useEffect, useMemo } from 'react';
import DOMPurify from 'dompurify';

/**
 * Async LaTeX Renderer
 * Refactored to prevent main-thread blocking during complex typesetting.
 */
export const LatexRenderer = ({ content, displayMode = false }: { content: string, displayMode?: boolean }) => {
  const [html, setHtml] = useState<string | null>(null);
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    let isMounted = true;
    
    const renderAsync = async () => {
      const katex = (window as any).katex;
      if (!katex) return false;
      if (!content) {
          if (isMounted) setHtml('');
          return true;
      }

      setIsReady(true);
      
      // Perform rendering in a microtask to avoid blocking paint
      await new Promise(resolve => setTimeout(resolve, 0));

      if (!isMounted) return;

      try {
        const forceDisplay = displayMode || content.includes('\\\\') || content.includes('\\begin') || content.length > 40;
        
        const rendered = katex.renderToString(content, { 
            throwOnError: false,
            displayMode: forceDisplay,
            trust: true,
            strict: false,
            macros: { "\\R": "\\mathbb{R}", "\\N": "\\mathbb{N}" },
            errorColor: '#ef4444'
        });
        
        if (isMounted) setHtml(rendered);
      } catch(e) {
        if (isMounted) setHtml(`<span class="text-red-500 font-mono text-xs">[Math Error]</span>`);
      }
      return true;
    };

    renderAsync();
    return () => { isMounted = false; };
  }, [content, displayMode]);

  if (!isReady || !html) {
    return (
      <div className={`flex items-center gap-2 animate-pulse ${displayMode ? 'my-4 justify-center' : 'inline-flex'}`}>
        <div className="w-2 h-2 bg-indigo-400 rounded-full"></div>
        <span className="text-[10px] font-bold text-gray-400 uppercase tracking-widest">Typesetting...</span>
      </div>
    );
  }

  if (displayMode || (content && (content.includes('\\frac') || content.includes('\\sum') || content.includes('\\sqrt')))) {
    return (
        <div className="math-textbook-card my-6 py-8 px-10 rounded-[32px] border border-amber-100 dark:border-amber-500/20 shadow-textbook overflow-x-auto no-scrollbar bg-amber-50/60 dark:bg-amber-900/15 relative group">
            <div className="absolute top-3 right-5 opacity-0 group-hover:opacity-100 transition-opacity">
                <span className="text-[8px] font-black text-gray-300 uppercase tracking-widest">KezaMath Engine</span>
            </div>
            <div className="flex justify-center" dangerouslySetInnerHTML={{ __html: html }} />
        </div>
    );
  }

  return (
    <span 
      className="inline-block max-w-full overflow-x-auto align-middle no-scrollbar px-1.5 py-0.5 bg-amber-50/60 dark:bg-amber-900/20 border border-amber-100 dark:border-amber-500/20 rounded-md" 
      dangerouslySetInnerHTML={{ __html: html }} 
    />
  );
};

// --- Semantic Keyword Patterns (Warm Study Mode) ---
const SEMANTIC_RULES: Array<{ pattern: RegExp; className: string; title?: string }> = [
  {
    pattern: /\b(step|steps|first|second|third|next|then|finally|key idea|important|remember|note:|tip)\b/gi,
    className: "text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-900/30 px-1 py-0.5 rounded font-bold border border-amber-100 dark:border-amber-500/30",
    title: "Key point"
  },
  {
    pattern: /\b(formula|definition|theorem|concept|equation|function|variable|graph|gradient|derivative|integral|vector|scalar|geometry|algebra|arithmetic)\b/gi,
    className: "text-teal-700 dark:text-teal-300 bg-teal-50 dark:bg-teal-900/30 px-1 py-0.5 rounded font-semibold border border-teal-100 dark:border-teal-500/30",
    title: "Core concept"
  },
  {
    pattern: /\b(solve|simplify|calculate|evaluate|factorise|expand|sketch|plot|draw|check)\b/gi,
    className: "text-orange-700 dark:text-orange-300 bg-orange-50 dark:bg-orange-900/25 px-1 py-0.5 rounded font-semibold border border-orange-100 dark:border-orange-500/30",
    title: "Action"
  },
  {
    pattern: /\b(caution|warning|mistake|error|undefined|divide by zero|careful)\b/gi,
    className: "text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-900/30 px-1 py-0.5 rounded font-bold border border-rose-100 dark:border-rose-500/30",
    title: "Watch out"
  }
];

const highlightSemanticText = (text: string) => {
  let result = text;
  SEMANTIC_RULES.forEach(rule => {
    result = result.replace(rule.pattern, (match) => {
      const titleAttr = rule.title ? ` title=\"${rule.title}\"` : "";
      return `<span class=\"${rule.className}\"${titleAttr}>${match}</span>`;
    });
  });
  return result;
};

const highlightSemanticInHtml = (html: string) => {
  return html
    .split(/(<[^>]+>)/g)
    .map(part => (part.startsWith("<") ? part : highlightSemanticText(part)))
    .join("");
};

export const RichTextRenderer = ({ content, className, enableSemantic = false }: { content: string, className?: string, enableSemantic?: boolean }) => {
  const [sanitizedHtml, setSanitizedHtml] = useState('');
  const [mathParts, setMathParts] = useState<string[]>([]);

  useEffect(() => {
    if (!content) return;
    const renderContent = async () => {
        const katex = (window as any).katex;
        let processedText = content;
        const mathSegments: string[] = [];
        
        // 1. Extract Math
        processedText = processedText.replace(/\$\$\s*([\s\S]*?)\s*\$\$/gs, (match, expr) => {
            if (!katex) return match;
            try {
                const rendered = katex.renderToString(expr, { throwOnError: false, displayMode: true, strict: false });
                mathSegments.push(`<div class="math-block-wrapper my-4 bg-amber-50/60 dark:bg-amber-900/20 border border-amber-100 dark:border-amber-500/20 rounded-2xl px-4 py-3 shadow-sm">${rendered}</div>`);
                return `__MATH_SEGMENT_${mathSegments.length - 1}__`;
            } catch (e) { return match; }
        });

        processedText = processedText.replace(/\$([^\s\$][^$]*?[^\s\$])\$/g, (match, expr) => {
            if (!katex) return match;
            try {
                const rendered = katex.renderToString(expr, { throwOnError: false, displayMode: false, strict: false });
                mathSegments.push(`<span class="math-inline-wrapper font-serif bg-amber-50/60 dark:bg-amber-900/20 border border-amber-100 dark:border-amber-500/20 rounded-md px-1.5 py-0.5">${rendered}</span>`);
                return `__MATH_SEGMENT_${mathSegments.length - 1}__`;
            } catch (e) { return match; }
        });

        processedText = processedText.replace(/###\s+(.*)/g, '<h3 class="text-lg font-black text-slate-900 dark:text-white mt-6 mb-3 uppercase tracking-wider font-display">$1</h3>');
        processedText = processedText.replace(/##\s+(.*)/g, '<h2 class="text-2xl font-black text-slate-900 dark:text-white mt-8 mb-5 border-b-2 border-keza-primary-500 pb-2 font-display">$1</h2>');

        let safeHtml = DOMPurify.sanitize(processedText, {
          ALLOWED_TAGS: ["b", "i", "em", "strong", "u", "br", "p", "div", "span", "ul", "ol", "li", "code", "pre", "blockquote"],
          ALLOWED_ATTR: ["class"]
        });

        safeHtml = safeHtml
            .replace(/\*\*(.*?)\*\*/g, '<strong class="font-bold text-slate-900 dark:text-white">$1</strong>')
            .replace(/\*(.*?)\*/g, '<em class="italic text-slate-700 dark:text-slate-300 font-serif">$1</em>')
            .replace(/\n/g, '<br/>');

        if (enableSemantic) {
          safeHtml = highlightSemanticInHtml(safeHtml);
        }

        setMathParts(mathSegments);
        setSanitizedHtml(safeHtml);
    };
    renderContent();
  }, [content]);

  // If semantic mode is on, we parse the non-math parts
  if (enableSemantic) {
      // Split by math placeholders
      const segments = sanitizedHtml.split(/(__MATH_SEGMENT_\d+__)/);
      return (
          <div className={`prose-sm md:prose-base dark:prose-invert leading-relaxed text-slate-900 dark:text-slate-100 ${className || ''}`}>
              {segments.map((seg, i) => {
                  const mathMatch = seg.match(/__MATH_SEGMENT_(\d+)__/);
                  if (mathMatch) {
                      const idx = parseInt(mathMatch[1], 10);
                      return <span key={i} dangerouslySetInnerHTML={{ __html: mathParts[idx] || '' }} />;
                  }
                  // Render regular text with semantic highlighting
                  return <span key={i} dangerouslySetInnerHTML={{ __html: seg }} />;
              })}
          </div>
      );
  }

  // Inject math back and sanitize final output (math parts come from KaTeX)
  const finalHtml = sanitizedHtml.replace(/__MATH_SEGMENT_(\d+)__/g, (_, index) => mathParts[parseInt(index, 10)] || '');
  const safeFinal = DOMPurify.sanitize(finalHtml, { ALLOWED_TAGS: undefined });

  return <div className={`prose-sm md:prose-base dark:prose-invert leading-relaxed text-slate-900 dark:text-slate-100 ${className || ''}`} dangerouslySetInnerHTML={{ __html: safeFinal }} />;
};
