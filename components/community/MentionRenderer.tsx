"use client";

import { Badge } from "@/components/ui/badge";

interface MentionRendererProps {
  content: string | any;
  className?: string;
}

export function MentionRenderer({
  content,
  className = "",
}: MentionRendererProps) {
  // Handle mixed content (text and mention objects)
  const renderMixedContent = (content: any): React.ReactNode[] => {
    // If content is null or undefined, return empty
    if (!content) {
      return [<span key="empty">""</span>];
    }

    // If content is already an array of React nodes, return as is
    if (Array.isArray(content)) {
      return content;
    }

    // Convert content to string and handle HTML
    let textContent = String(content);

    // Remove any HTML tags that might be present
    textContent = textContent.replace(/<[^>]*>/g, "");

    // Decode HTML entities
    textContent = textContent
      .replace(/&amp;/g, "&")
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">")
      .replace(/&quot;/g, '"')
      .replace(/&#39;/g, "'")
      .replace(/&nbsp;/g, " ");

    // Handle mentions - look for @username patterns
    const mentionRegex = /@(\w+)/g;
    const result: React.ReactNode[] = [];
    let lastIndex = 0;
    let match;

    // Reset regex state
    mentionRegex.lastIndex = 0;

    while ((match = mentionRegex.exec(textContent)) !== null) {
      // Add text before the mention
      if (match.index > lastIndex) {
        result.push(
          <span key={`text-${lastIndex}`}>
            {textContent.slice(lastIndex, match.index)}
          </span>
        );
      }

      // Add the mention as a badge
      result.push(
        <Badge
          key={`mention-${match.index}`}
          variant="secondary"
          className="inline-flex items-center px-1.5 py-0.5 text-xs font-medium bg-blue-100 text-blue-800 border border-blue-200 rounded-md mx-0.5"
        >
          {match[0]}
        </Badge>
      );

      lastIndex = match.index + match[0].length;
    }

    // Add remaining text after the last mention
    if (lastIndex < textContent.length) {
      result.push(
        <span key={`text-${lastIndex}`}>{textContent.slice(lastIndex)}</span>
      );
    }

    // If no mentions found, return the cleaned text
    return result.length > 0 ? result : [<span key="text">{textContent}</span>];
  };

  return (
    <div className={`whitespace-pre-wrap ${className}`}>
      {renderMixedContent(content)}
    </div>
  );
}
