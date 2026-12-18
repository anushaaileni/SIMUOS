import './DeadlockVisualization.css';

function DeadlockVisualization({
  available,
  allocation,
  requestMatrix,
  maxNeed,
  processIndex,
  requestVector,
  result
}) {
  function parse(value, fallback) {
    try {
      const parsed = typeof value === 'string'
        ? JSON.parse(value)
        : value;

      return Array.isArray(parsed) ? parsed : fallback;
    } catch {
      return fallback;
    }
  }

  const baseAvailable = parse(available, []);
  const baseAllocation = parse(allocation, []);
  const baseRequests = parse(requestMatrix, []);
  const requestedVector = parse(requestVector, []);

  const algorithm = result?.algorithm || 'Deadlock Detection';
  const isBanker = algorithm.toLowerCase().includes('banker');
  const isAvoidance = algorithm.toLowerCase().includes('avoidance');

  const currentAllocation =
    result?.allocation_matrix || baseAllocation;

  const currentAvailable =
    result?.available_resources || baseAvailable;

  const processCount = currentAllocation.length;
  const resourceCount = currentAvailable.length;

  let currentRequests = baseRequests;
  let edgeDescription = 'Outstanding Requests';

  if (isBanker && result?.need_matrix) {
    currentRequests = result.need_matrix;
    edgeDescription = 'Remaining Need';
  }

  if (isAvoidance) {
    // A granted request has become an allocation.
    // A denied request remains a proposed request.
    currentRequests = currentAllocation.map((_, index) =>
      result?.granted === true
        ? currentAvailable.map(() => 0)
        : index === Number(processIndex)
          ? requestedVector
          : currentAvailable.map(() => 0)
    );

    edgeDescription = result?.granted
      ? 'Granted Allocation'
      : 'Proposed Request';
  }

  const processIds = currentAllocation.map((_, index) => `P${index}`);
  const deadlocked = new Set(result?.deadlocked_processes || []);

  const width = 900;
  const height = Math.max(
    350,
    processCount * 105 + 70,
    resourceCount * 135 + 100
  );

  const processY = (index) =>
    processCount === 1
      ? height / 2
      : 70 + index * ((height - 140) / (processCount - 1));

  const resourceY = (index) =>
    resourceCount === 1
      ? height / 2
      : 80 + index * ((height - 160) / (resourceCount - 1));

  const allocationEdges = [];
  const requestEdges = [];

  currentAllocation.forEach((row, process) => {
    row.forEach((quantity, resource) => {
      if (Number(quantity) > 0) {
        allocationEdges.push({ process, resource, quantity });
      }
    });
  });

  currentRequests.forEach((row, process) => {
    row.forEach((quantity, resource) => {
      if (Number(quantity) > 0) {
        requestEdges.push({ process, resource, quantity });
      }
    });
  });

  const safeSequence = result?.safe_sequence || [];

  function getExplanation() {
    if (!result) {
      return 'Allocation arrows show resources currently held by processes. Request arrows show resources being requested. Run an algorithm to see its decision and explanation.';
    }

    if (result.deadlock_detected !== undefined) {
      return result.deadlock_detected
        ? `Deadlock detected. The algorithm identified ${result.deadlocked_processes?.join(', ')} as deadlocked. These processes are waiting for resources that cannot currently be released by the other blocked processes.`
        : 'No deadlock was detected. The detection algorithm found that the processes can complete with the currently available resources and outstanding requests.';
    }

    if (result.safe_state !== undefined) {
      return result.safe_state
        ? `The system is safe. Banker’s Algorithm found a sequence in which every process can finish: ${safeSequence.join(' → ')}.`
        : 'The system is unsafe. Banker’s Algorithm could not find a safe sequence in which all processes can complete.';
    }

    if (result.granted !== undefined) {
      return result.granted
        ? `The request from P${processIndex} was granted. The tentative allocation was safe, so the resources were allocated and the system remained in a safe state.`
        : `The request from P${processIndex} was denied. Granting this request would make the request unavailable or the resulting system state unsafe. The existing allocation was preserved.`;
    }

    return 'Review the process-resource graph to understand the current allocation and resource dependencies.';
  }

  if (!processCount || !resourceCount) {
    return (
      <div className="deadlock-viz">
        Enter valid allocation and available-resource matrices to display the graph.
      </div>
    );
  }

  return (
    <section className="deadlock-viz">

      <div className="deadlock-viz-heading">
        <div>
          <span className="deadlock-viz-eyebrow">LIVE OS VISUALIZATION</span>
          <h3>Resource Allocation Graph</h3>
          <p>Visual representation of process-resource dependencies.</p>
        </div>

        <span className="deadlock-viz-badge">{algorithm}</span>
      </div>

      <div className="deadlock-viz-legend">
        <span><i className="deadlock-allocation-key" /> Resource → Process: Allocation</span>
        <span><i className="deadlock-request-key" /> Process → Resource: {edgeDescription}</span>
        <span><i className="deadlock-process-key" /> Process</span>
        <span><i className="deadlock-resource-key" /> Resource</span>
      </div>

      <div className="deadlock-viz-canvas">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          role="img"
          aria-label="Resource allocation graph"
          width="100%"
          height={height}
        >
          <defs>
            <marker
              id="deadlock-allocation-arrow"
              markerWidth="8"
              markerHeight="8"
              refX="7"
              refY="3"
              orient="auto"
            >
              <path d="M0,0 L0,6 L7,3 z" fill="#2563eb" />
            </marker>

            <marker
              id="deadlock-request-arrow"
              markerWidth="8"
              markerHeight="8"
              refX="7"
              refY="3"
              orient="auto"
            >
              <path d="M0,0 L0,6 L7,3 z" fill="#d97706" />
            </marker>
          </defs>

          {/* Allocation arrows: Resource to Process */}
          {allocationEdges.map((edge, index) => {
            const y1 = resourceY(edge.resource);
            const y2 = processY(edge.process);
            const middleY = (y1 + y2) / 2 + 15;

            return (
              <g key={`allocation-${index}`}>
                <path
                  d={`M655 ${y1} C500 ${y1}, 395 ${middleY}, 245 ${y2}`}
                  fill="none"
                  stroke="#2563eb"
                  strokeWidth="2.8"
                  markerEnd="url(#deadlock-allocation-arrow)"
                />
                <text
                  x="445"
                  y={middleY + 13}
                  fill="#1d4ed8"
                  fontSize="13"
                  fontWeight="bold"
                  textAnchor="middle"
                >
                  {edge.quantity}
                </text>
              </g>
            );
          })}

          {/* Request or remaining-need arrows */}
          {requestEdges.map((edge, index) => {
            const y1 = processY(edge.process);
            const y2 = resourceY(edge.resource);
            const middleY = (y1 + y2) / 2 - 15;

            return (
              <g key={`request-${index}`}>
                <path
                  d={`M245 ${y1} C395 ${y1}, 500 ${middleY}, 655 ${y2}`}
                  fill="none"
                  stroke="#d97706"
                  strokeWidth="2.8"
                  strokeDasharray="7 4"
                  markerEnd="url(#deadlock-request-arrow)"
                />
                <text
                  x="460"
                  y={middleY - 9}
                  fill="#b45309"
                  fontSize="13"
                  fontWeight="bold"
                  textAnchor="middle"
                >
                  {edge.quantity}
                </text>
              </g>
            );
          })}

          {/* Process nodes */}
          {processIds.map((id, index) => {
            const y = processY(index);
            const isDeadlocked = deadlocked.has(id);
            const isSafe = safeSequence.includes(id);

            return (
              <g key={id}>
                <rect
                  x="55"
                  y={y - 28}
                  width="190"
                  height="56"
                  rx="11"
                  fill={isDeadlocked ? '#fee2e2' : '#dbeafe'}
                  stroke={isDeadlocked ? '#dc2626' : '#2563eb'}
                  strokeWidth="2"
                />

                <text
                  x="150"
                  y={y - 3}
                  textAnchor="middle"
                  fill={isDeadlocked ? '#b91c1c' : '#1e40af'}
                  fontWeight="bold"
                  fontSize="16"
                >
                  {id}
                </text>

                <text
                  x="150"
                  y={y + 15}
                  textAnchor="middle"
                  fill={isDeadlocked ? '#991b1b' : '#475569'}
                  fontSize="11"
                >
                  {isDeadlocked
                    ? 'DEADLOCKED'
                    : isSafe
                      ? `SAFE ORDER ${safeSequence.indexOf(id) + 1}`
                      : 'PROCESS'}
                </text>
              </g>
            );
          })}

          {/* Resource nodes */}
          {Array.from({ length: resourceCount }, (_, index) => {
            const y = resourceY(index);
            const allocated = currentAllocation.reduce(
              (sum, row) => sum + Number(row?.[index] || 0),
              0
            );
            const free = Number(currentAvailable[index] || 0);

            return (
              <g key={`R${index}`}>
                <rect
                  x="655"
                  y={y - 32}
                  width="190"
                  height="64"
                  rx="9"
                  fill="#dcfce7"
                  stroke="#16a34a"
                  strokeWidth="2"
                />

                <text
                  x="750"
                  y={y - 7}
                  textAnchor="middle"
                  fill="#166534"
                  fontWeight="bold"
                  fontSize="16"
                >
                  R{index}
                </text>

                <text
                  x="750"
                  y={y + 13}
                  textAnchor="middle"
                  fill="#166534"
                  fontSize="11"
                >
                  Free: {free} | Held: {allocated}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Algorithm-specific decision */}
      <div className="deadlock-viz-why">
        <span>WHY DID THIS HAPPEN?</span>
        <p>{getExplanation()}</p>
      </div>

      {/* Banker's Algorithm result */}
      {isBanker && result.need_matrix && (
        <div className="deadlock-viz-detail">
          <h4>Banker's Algorithm — Need Matrix</h4>
          <p>Need = Maximum Need − Current Allocation.</p>

          <div className="deadlock-viz-need-grid">
            {result.need_matrix.map((row, index) => (
              <div key={index}>
                <strong>P{index}</strong>
                <span>{row.join(' , ')}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Safe sequence */}
      {(isBanker || isAvoidance) && (
        <div className="deadlock-viz-detail">
          <h4>Safe Sequence</h4>

          {safeSequence.length > 0 ? (
            <div className="deadlock-viz-safe-sequence">
              {safeSequence.map((process, index) => (
                <span key={`${process}-${index}`}>
                  {process}
                </span>
              ))}
            </div>
          ) : (
            <p>
              {result?.safe_state === false || result?.granted === false
                ? 'No safe sequence was returned for this result.'
                : 'Run the algorithm to calculate a safe sequence.'}
            </p>
          )}
        </div>
      )}

      {/* Deadlock avoidance decision */}
      {isAvoidance && result?.granted !== undefined && (
        <div className={`deadlock-viz-decision ${result.granted ? 'granted' : 'denied'}`}>
          <span>RESOURCE REQUEST DECISION</span>
          <strong>{result.granted ? 'REQUEST GRANTED' : 'REQUEST DENIED'}</strong>
          <p>
            Process: P{processIndex} | Request: [{requestedVector.join(', ')}]
          </p>
          <p>{result.message}</p>
        </div>
      )}

      <div className="deadlock-viz-note">
        Allocation arrows point from resources to processes. Request arrows
        point from processes to resources. In Banker's Algorithm, orange arrows
        represent remaining need, not necessarily an immediate outstanding request.
        A cycle alone does not always prove deadlock when resource types have
        multiple instances.
      </div>

    </section>
  );
}

export default DeadlockVisualization;
