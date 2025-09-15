import { ToolExecution, ResourceDiscovery } from '../types/types';

interface RightPanelProps {
  isOpen: boolean;
  onClose: () => void;
  selectedTool: ToolExecution | null;
  resourceDiscovery: ResourceDiscovery;
}

export function RightPanel({ 
  isOpen, 
  onClose, 
  selectedTool, 
  resourceDiscovery 
}: RightPanelProps) {
  const formatJson = (obj: any): string => {
    if (!obj) return '';
    try {
      return JSON.stringify(obj, null, 2);
    } catch {
      return String(obj);
    }
  };

  const extractScreenshotPath = (result: any): string | null => {
    if (!result) return null;
    
    let screenshotPath = null;
    
    // Check for screenshot_relative_path (file path)
    if (result.data?.screenshot_relative_path) screenshotPath = result.data.screenshot_relative_path;
    else if (result.screenshot_relative_path) screenshotPath = result.screenshot_relative_path;
    else if (result.screenshot_path) screenshotPath = result.screenshot_path;
    else if (result.data?.screenshot_path) screenshotPath = result.data.screenshot_path;
    else if (result.screenshot) screenshotPath = result.screenshot;
    else {
      // Check for filename patterns in the result string
      const resultStr = JSON.stringify(result);
      const screenshotMatch = resultStr.match(/screenshot_[a-f0-9]+_\d+\.png/);
      if (screenshotMatch) screenshotPath = screenshotMatch[0];
    }
    
    if (!screenshotPath) return null;
    
    // If the path starts with "screenshots/", extract just the filename
    if (screenshotPath.startsWith('screenshots/')) {
      return screenshotPath.substring('screenshots/'.length);
    }
    
    // If it's just a filename (like "screenshot_*.png"), return as-is
    return screenshotPath;
  };

  const isVisualAnalysisTool = (toolName: string): boolean => {
    return [
      'analyze_website_visually',
      'get_url_metadata'
    ].includes(toolName);
  };

  return (
    <div className={`right-panel ${isOpen ? 'open' : ''}`}>
      <div className="panel-header">
        <div className="panel-title">Tool Details</div>
        <button 
          className="close-button"
          onClick={onClose}
          title="Close panel"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor">
            <path d="M19,6.41L17.59,5L12,10.59L6.41,5L5,6.41L10.59,12L5,17.59L6.41,19L12,13.41L17.59,19L19,17.59L13.41,12L19,6.41Z" />
          </svg>
        </button>
      </div>

      <div className="panel-content">
        {selectedTool && (
          <div className="tool-details">
            <h3>Tool Information</h3>
            <div className="tool-info-grid">
              <div className="info-item">
                <span className="info-label">Tool Name:</span>
                <span className="info-value">{selectedTool.toolName}</span>
              </div>
              <div className="info-item">
                <span className="info-label">Status:</span>
                <span className={`info-value status-${selectedTool.status}`}>
                  {selectedTool.status}
                </span>
              </div>
              <div className="info-item">
                <span className="info-label">Timestamp:</span>
                <span className="info-value">{selectedTool.timestamp}</span>
              </div>
              {selectedTool.duration && (
                <div className="info-item">
                  <span className="info-label">Duration:</span>
                  <span className="info-value">{selectedTool.duration.toFixed(2)}s</span>
                </div>
              )}
              {selectedTool.url && (
                <div className="info-item">
                  <span className="info-label">URL:</span>
                  <span className="info-value url">{selectedTool.url}</span>
                </div>
              )}
            </div>

            {selectedTool.arguments && (
              <div className="tool-section">
                <h4>Arguments</h4>
                <pre className="json-content">
                  {formatJson(selectedTool.arguments)}
                </pre>
              </div>
            )}

            {/* Screenshot Display for Visual Analysis Tools */}
            {selectedTool.result && isVisualAnalysisTool(selectedTool.toolName) && 
             extractScreenshotPath(selectedTool.result) && (
              <div className="tool-section">
                <h4>Screenshot</h4>
                <div className="screenshot-container">
                  <img 
                    src={`https://amaisuperagent-1.onrender.com/screenshots/${extractScreenshotPath(selectedTool.result)}`}
                    alt={`Screenshot for ${selectedTool.toolName}`}
                    className="screenshot-image"
                    onLoad={() => {
                      console.log('Screenshot loaded successfully:', extractScreenshotPath(selectedTool.result));
                    }}
                    onError={(e) => {
                      console.error('Failed to load screenshot:', extractScreenshotPath(selectedTool.result));
                      const img = e.target as HTMLImageElement;
                      img.style.display = 'none';
                      // Show error message
                      const container = img.parentElement;
                      if (container && !container.querySelector('.screenshot-error')) {
                        const errorDiv = document.createElement('div');
                        errorDiv.className = 'screenshot-error';
                        errorDiv.textContent = 'Failed to load screenshot';
                        container.appendChild(errorDiv);
                      }
                    }}
                  />
                </div>
              </div>
            )}

            {selectedTool.result && (
              <div className="tool-section">
                <h4>Result</h4>
                <pre className="json-content">
                  {formatJson(selectedTool.result)}
                </pre>
              </div>
            )}
          </div>
        )}

        {resourceDiscovery.isActive && (
          <div className="resource-panel">
            <h3>Resource Discovery Status</h3>
            <div className="resource-stats-detailed">
              <div className="resource-item">
                <span className="resource-label">Status:</span>
                <span className="resource-value">
                  {resourceDiscovery.isComplete ? 'Complete' : 'In Progress'}
                </span>
              </div>
              <div className="resource-item">
                <span className="resource-label">Resources Found:</span>
                <span className="resource-value">{resourceDiscovery.resourceCount}</span>
              </div>
              <div className="resource-item">
                <span className="resource-label">Time Elapsed:</span>
                <span className="resource-value">{resourceDiscovery.totalTime.toFixed(1)}s</span>
              </div>
              {resourceDiscovery.query && (
                <div className="resource-item">
                  <span className="resource-label">Query:</span>
                  <span className="resource-value">{resourceDiscovery.query}</span>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
