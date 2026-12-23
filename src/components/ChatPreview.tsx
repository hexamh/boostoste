import { Avatar } from './ui/Avatar';

interface ChatPreviewProps {
  html: string;
  author?: string;
  time?: string;
  caption?: string;
}

export function ChatPreview({ html, author = 'Sentinel', time = 'now', caption }: ChatPreviewProps) {
  return (
    <div className="chat-preview">
      <div className="chat-preview-head">
        <span className="preview-label">Live preview</span>
        {caption && <span className="preview-caption">{caption}</span>}
      </div>
      <div className="preview-bubble-row">
        <Avatar name={author} size={28} />
        <div className="preview-bubble">
          <div className="preview-author">{author}</div>
          <div className="preview-text" dangerouslySetInnerHTML={{ __html: html }} />
          <div className="preview-time">{time}</div>
        </div>
      </div>
    </div>
  );
}

export function sanitizePreview(template: string, vars: Record<string, string>): string {
  let html = String(template || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
  html = html.replace(/&lt;(\/?)(b|i|u|s|code|pre)&gt;/gi, '<$1$2>');
  html = html
    .replace(/\{name\}/g, vars.name || 'friend')
    .replace(/\{chat\}/g, vars.chat || 'Your group')
    .replace(/\{count\}/g, vars.count || '1,234');
  return html.replace(/\n/g, '<br/>');
}
