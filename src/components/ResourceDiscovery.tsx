interface ResourceDiscoveryProps {
  resourceCount: number;
  totalTime: number;
  isComplete: boolean;
  query: string;
}

export function ResourceDiscovery({ 
  resourceCount, 
  totalTime, 
  isComplete, 
  query 
}: ResourceDiscoveryProps) {
  return (
    <div className={`resource-discovery ${isComplete ? 'complete' : ''}`}>
      <div className="resource-header">
        <div className="resource-title">
          {isComplete ? '✅ Resources Discovered Successfully' : '🔍 Discovering Resources...'}
        </div>
        <div className="resource-stats">
          <span>{resourceCount} RESOURCES</span>
          <span>{totalTime.toFixed(1)}s TIME</span>
        </div>
      </div>
      {query && (
        <div className="resource-query">
          {query}
        </div>
      )}
    </div>
  );
}
