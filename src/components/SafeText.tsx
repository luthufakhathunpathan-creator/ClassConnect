import React from 'react';

/**
 * Safely renders light markdown-style text (headings, bullets, bold, inline code)
 * strictly as React elements with zero raw HTML injection.
 */
export function SafeText({ text, className = '' }: { text: string; className?: string }) {
  const lines = text.split('\n');

  const renderInline = (line: string, keyPrefix: string) => {
    const parts = line.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
    return parts.map((part, idx) => {
      if (part.startsWith('**') && part.endsWith('**')) {
        return (
          <strong key={`${keyPrefix}-${idx}`} className="font-semibold text-[#0F172A]">
            {part.slice(2, -2)}
          </strong>
        );
      }
      if (part.startsWith('`') && part.endsWith('`')) {
        return (
          <code
            key={`${keyPrefix}-${idx}`}
            className="font-mono text-[0.9em] bg-[#F1F5F9] text-[#1E293B] px-1.5 py-0.5 rounded"
          >
            {part.slice(1, -1)}
          </code>
        );
      }
      return <React.Fragment key={`${keyPrefix}-${idx}`}>{part}</React.Fragment>;
    });
  };

  return (
    <div className={`space-y-2 text-[14.5px] leading-relaxed text-[#334155] ${className}`}>
      {lines.map((rawLine, index) => {
        const line = rawLine.trim();
        if (!line) return <div key={index} className="h-1" />;

        if (line.startsWith('### ')) {
          return (
            <h4 key={index} className="font-display font-semibold text-[15px] text-[#0F172A] pt-2">
              {renderInline(line.slice(4), `h3-${index}`)}
            </h4>
          );
        }
        if (line.startsWith('## ')) {
          return (
            <h3 key={index} className="font-display font-semibold text-[16px] text-[#0F172A] pt-2">
              {renderInline(line.slice(3), `h2-${index}`)}
            </h3>
          );
        }
        if (line.startsWith('- ') || line.startsWith('* ')) {
          return (
            <div key={index} className="flex gap-2.5 pl-1">
              <span className="text-[#6D5BD0] select-none" aria-hidden="true">•</span>
              <span className="flex-1">{renderInline(line.slice(2), `li-${index}`)}</span>
            </div>
          );
        }
        const numberedMatch = line.match(/^(\d+)\.\s+(.*)$/);
        if (numberedMatch) {
          return (
            <div key={index} className="flex gap-2.5 pl-1">
              <span className="font-mono text-xs text-[#2563EB] pt-0.5 tabular-nums select-none">
                {numberedMatch[1]}.
              </span>
              <span className="flex-1">{renderInline(numberedMatch[2], `ol-${index}`)}</span>
            </div>
          );
        }

        return <p key={index}>{renderInline(line, `p-${index}`)}</p>;
      })}
    </div>
  );
}
