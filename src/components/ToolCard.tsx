import { ToolExecution } from '../types/types';

interface ToolCardProps {
  tool: ToolExecution;
  onView: () => void;
}

export function ToolCard({ tool, onView }: ToolCardProps) {
  const getToolDisplayName = (toolName: string): string => {
    switch (toolName) {
      case 'brave_search':
        return 'Brave Search';
      case 'google_search':
        return 'Google Search';
      case 'wikipedia_search':
        return 'Wikipedia Search';
      case 'fetch_page_content':
        return 'Read';
      case 'analyze_website_visually':
        return 'Capture Screen';
      case 'get_url_metadata':
        return 'Understand Metadata';
      default:
        return toolName.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
    }
  };

  const getToolIconElement = (toolName: string): JSX.Element => {
    switch (toolName) {
      case 'brave_search':
      case 'google_search':
      case 'wikipedia_search':
        return (
          <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
            <path d="M9.5,3A6.5,6.5 0 0,1 16,9.5C16,11.11 15.41,12.59 14.44,13.73L14.71,14H15.5L20.5,19L19,20.5L14,15.5V14.71L13.73,14.44C12.59,15.41 11.11,16 9.5,16A6.5,6.5 0 0,1 3,9.5A6.5,6.5 0 0,1 9.5,3M9.5,5C7,5 5,7 5,9.5C5,12 7,14 9.5,14C12,14 14,12 14,9.5C14,7 12,5 9.5,5Z" />
          </svg>
        );
      case 'fetch_page_content':
        return (
          <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
            <path d="M14,2H6A2,2 0 0,0 4,4V20A2,2 0 0,0 6,22H18A2,2 0 0,0 20,20V8L14,2M18,20H6V4H13V9H18V20Z" />
          </svg>
        );
      case 'capture_website_screenshot':
        return (
          <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
            <path d="M9,2V8H7V2H9M13,2V8H11V2H13M17,2V8H15V2H17M19,10V12H5V10H19M19,14V20H17V14H19M13,14V20H11V14H13M9,14V20H7V14H9M5,14V20H3V14H5Z" />
          </svg>
        );
      case 'get_url_metadata':
        return (
          <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
            <path d="M8.5,13.5L11,16.5L14.5,12L19,18H5M21,19V5C21,3.89 20.1,3 19,3H5A2,2 0 0,0 3,5V19A2,2 0 0,0 5,21H19A2,2 0 0,0 21,19Z" />
          </svg>
        );
      default:
        return (
          <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
            <path d="M22.7,19L13.6,9.9C14.5,7.6 14,4.9 12.1,3C10.1,1 7.1,0.6 4.7,1.7L9,6L6,9L1.6,4.7C0.4,7.1 0.9,10.1 2.9,12.1C4.8,14 7.5,14.5 9.8,13.6L18.9,22.7C19.3,23.1 19.9,23.1 20.3,22.7L22.6,20.4C23.1,20 23.1,19.3 22.7,19Z" />
          </svg>
        );
    }
  };

  const formatUrl = (url: string): string => {
    if (!url) return '';
    try {
      const urlObj = new URL(url);
      return urlObj.hostname + urlObj.pathname;
    } catch {
      return url.length > 50 ? url.substring(0, 50) + '...' : url;
    }
  };

  return (
    <div className="tool-card">
      <div className="tool-info">
        <span className="tool-label">Using Tool</span>
        <span className="tool-separator">|</span>
        <div className="tool-icon">{getToolIconElement(tool.toolName)}</div>
        <span className="tool-name">{getToolDisplayName(tool.toolName)}</span>
        {tool.url && (
          <span className="tool-url">{formatUrl(tool.url)}</span>
        )}
      </div>
      
      <div className="tool-status">
        <div className={`status-indicator ${tool.status}`} />
        {tool.duration && tool.status === 'completed' && (
          <span className="duration">{tool.duration.toFixed(1)}s</span>
        )}
        <button 
          className="view-button"
          onClick={onView}
        >
          View
        </button>
      </div>
    </div>
  );
}
