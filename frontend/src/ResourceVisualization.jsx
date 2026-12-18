import './ResourceVisualization.css';

function ResourceVisualization({ status, result }) {
  const total = status?.total_resources || {};
  const available = status?.available_resources || {};
  const allocations = status?.allocations || {};

  const names = Object.keys(total);

  const totalCount = Object.values(total).reduce(
    (sum, value) => sum + value, 0
  );

  const availableCount = Object.values(available).reduce(
    (sum, value) => sum + value, 0
  );

  const allocatedCount = totalCount - availableCount;

  const processEntries = Object.entries(allocations).map(
    ([processId, resources]) => ({
      processId,
      resources: Object.entries(resources).filter(
        ([, quantity]) => quantity > 0
      )
    })
  );

  function getExplanation() {
    if (!status) {
      return 'Initialize the resource pool to begin monitoring available and allocated resources.';
    }

    if (result?.allocated_resources) {
      const details = Object.entries(result.allocated_resources)
        .map(([name, quantity]) => `${quantity} ${name}`)
        .join(', ');

      return `The request from process ${result.process_id} was granted. The system had enough available resources, so ${details} were allocated. Available quantities decreased and the process allocation was updated.`;
    }

    if (result?.released_resources) {
      const details = Object.entries(result.released_resources)
        .map(([name, quantity]) => `${quantity} ${name}`)
        .join(', ');

      return `Process ${result.process_id} released ${details}. Those resources were returned to the available pool. The process allocation and available quantities have been updated.`;
    }

    if (result?.total_resources) {
      return 'The resource pool was initialized. All configured resources are currently available because no process has received an allocation yet.';
    }

    return 'The visualization shows the current system state. Available resources equal total resources minus the resources currently allocated to processes. Requests that exceed availability are rejected by the resource manager.';
  }

  return (
    <section className="resource-visualization">

      <div className="resource-viz-heading">
        <div>
          <span className="resource-viz-eyebrow">LIVE SYSTEM STATE</span>
          <h3>Resource Allocation Visualization</h3>
          <p>Monitor resource availability and process ownership.</p>
        </div>

        <span className={`resource-viz-badge ${status ? 'connected' : ''}`}>
          {status ? 'SYSTEM INITIALIZED' : 'NOT INITIALIZED'}
        </span>
      </div>

      {status ? (
        <>
          {/* Overall resource statistics */}
          <div className="resource-viz-stats">
            <div>
              <span>Total Resources</span>
              <strong>{totalCount}</strong>
            </div>

            <div>
              <span>Allocated</span>
              <strong>{allocatedCount}</strong>
            </div>

            <div>
              <span>Available</span>
              <strong>{availableCount}</strong>
            </div>

            <div>
              <span>Active Processes</span>
              <strong>{processEntries.length}</strong>
            </div>
          </div>

          {/* Individual resource pools */}
          <div className="resource-viz-pools">
            <div className="resource-viz-section-title">
              <strong>Resource Pool</strong>
              <span>Total versus available units</span>
            </div>

            <div className="resource-viz-pool-grid">
              {names.map((name) => {
                const totalUnits = total[name];
                const availableUnits = available[name] ?? 0;
                const usedUnits = totalUnits - availableUnits;
                const usedPercent = totalUnits > 0
                  ? (usedUnits / totalUnits) * 100
                  : 0;

                return (
                  <div className="resource-viz-pool" key={name}>
                    <div className="resource-viz-pool-top">
                      <strong>{name}</strong>
                      <span>{availableUnits} / {totalUnits} available</span>
                    </div>

                    <div className="resource-viz-bar">
                      <div
                        className="resource-viz-used"
                        style={{ width: `${usedPercent}%` }}
                      />
                      <div
                        className="resource-viz-free"
                        style={{ width: `${100 - usedPercent}%` }}
                      />
                    </div>

                    <div className="resource-viz-legend">
                      <span>Allocated: {usedUnits}</span>
                      <span>Free: {availableUnits}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Process allocation */}
          <div className="resource-viz-processes">
            <div className="resource-viz-section-title">
              <strong>Process Resource Allocation</strong>
              <span>Resources currently held by each process</span>
            </div>

            {processEntries.length === 0 ? (
              <div className="resource-viz-empty">
                No processes currently hold resources.
              </div>
            ) : (
              <div className="resource-viz-process-grid">
                {processEntries.map(({ processId, resources }) => (
                  <div className="resource-viz-process" key={processId}>
                    <div className="resource-viz-process-title">
                      <strong>{processId}</strong>
                      <span>Allocated</span>
                    </div>

                    {resources.length === 0 ? (
                      <p>No resources held.</p>
                    ) : (
                      <div className="resource-viz-chips">
                        {resources.map(([name, quantity]) => (
                          <span key={name}>
                            {name}: {quantity}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Explanation */}
          <div className="resource-viz-why">
            <span>WHY DID THIS HAPPEN?</span>
            <p>{getExplanation()}</p>
          </div>
        </>
      ) : (
        <div className="resource-viz-empty">
          Initialize resources to display the live resource pool.
        </div>
      )}

      {/* Latest operation */}
      {result?.message && (
        <div className="resource-viz-event">
          <span>LATEST SYSTEM EVENT</span>
          <strong>{result.message}</strong>
        </div>
      )}

    </section>
  );
}

export default ResourceVisualization;
