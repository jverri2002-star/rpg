import React from 'react';

interface MarkdownTextProps {
  content: string;
}

const MarkdownText: React.FC<MarkdownTextProps> = ({ content }) => {
  // Simple regex parser for basic formatting
  // Supported: **bold**, *italic*, \n line breaks, - lists, # headers

  if (!content) return null;

  // Split content by newlines to handle block elements
  const lines = content.split('\n');

  return (
    <div className="prose prose-invert max-w-none text-gray-300">
      {lines.map((line, i) => {
        const trimmed = line.trim();
        
        // List items
        if (trimmed.startsWith('- ')) {
           return (
             <li key={i} className="ml-4 list-disc marker:text-fantasy-gold pl-1">
               {renderInline(trimmed.substring(2))}
             </li>
           );
        }
        
        // Headers
        if (trimmed.startsWith('### ')) {
            return <h3 key={i} className="text-lg font-bold text-fantasy-gold mt-4 mb-2 font-serif">{renderInline(trimmed.substring(4))}</h3>;
        }
        if (trimmed.startsWith('## ')) {
            return <h2 key={i} className="text-xl font-bold text-fantasy-gold mt-5 mb-3 border-b border-fantasy-700 pb-1 font-serif">{renderInline(trimmed.substring(3))}</h2>;
        }
        if (trimmed.startsWith('# ')) {
            return <h1 key={i} className="text-2xl font-bold text-fantasy-gold mt-6 mb-4 border-b border-fantasy-700 pb-2 font-serif">{renderInline(trimmed.substring(2))}</h1>;
        }
        
        // Quote / Blockquote (often used for read-aloud text in D&D)
        if (trimmed.startsWith('> ')) {
            return (
                <blockquote key={i} className="border-l-4 border-fantasy-gold pl-4 italic text-fantasy-parchment my-4 bg-fantasy-800/50 py-2 pr-2 rounded-r">
                    {renderInline(trimmed.substring(2))}
                </blockquote>
            );
        }

        // Empty lines
        if (!trimmed) {
            return <div key={i} className="h-3"></div>;
        }

        // Standard Paragraph
        return <p key={i} className="leading-relaxed mb-2">{renderInline(line)}</p>;
      })}
    </div>
  );
};

const renderInline = (text: string) => {
  // Split by bold (**) and italic (*) syntax
  // Note: This is a simplified parser. It handles **bold** and *italic* but might struggle with nested complex cases.
  const parts = text.split(/(\*\*.*?\*\*|\*.*?\*|`.*?`)/g);
  
  return parts.map((part, index) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      return <strong key={index} className="text-fantasy-gold font-semibold">{part.slice(2, -2)}</strong>;
    }
    if (part.startsWith('*') && part.endsWith('*')) {
      return <em key={index} className="text-gray-400 italic">{part.slice(1, -1)}</em>;
    }
    if (part.startsWith('`') && part.endsWith('`')) {
      return <code key={index} className="bg-fantasy-800 text-fantasy-gold px-1 rounded text-sm font-mono">{part.slice(1, -1)}</code>;
    }
    return part;
  });
};

export default MarkdownText;