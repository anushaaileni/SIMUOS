import { useEffect, useState } from 'react';
import './DiskVisualization.css';

function DiskVisualization({
  result,
  requestText,
  initialHead,
  diskSize,
  direction
}) {
  const sequence = result.seek_sequence || [];

  const [stepIndex, setStepIndex] = useState(0);
  const [playing, setPlaying] = useState(false);

  const requests = (() => {
    try {
      const parsed = JSON.parse(requestText);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  })();

  const size = Number(diskSize);
  const maxTrack = Math.max(1, size - 1);
  const startDirection = String(direction).toLowerCase();
  const algorithm = String(result.algorithm || '').toUpperCase();

  const currentTrack = sequence[stepIndex] ?? Number(initialHead);
  const previousTrack =
    stepIndex > 0 ? sequence[stepIndex - 1] : currentTrack;

  const positionX = (track) =>
    45 + (Math.min(Math.max(Number(track), 0), maxTrack) / maxTrack) * 810;

  // Reset the animation whenever a new algorithm result arrives.
  useEffect(() => {
    setStepIndex(0);
    setPlaying(false);
  }, [result]);

  // Automatically advance the simulation during playback.
  useEffect(() => {
    if (!playing) return undefined;

    if (stepIndex >= sequence.length - 1) {
      setPlaying(false);
      return undefined;
    }

    const timer = window.setTimeout(() => {
      setStepIndex((current) =>
        Math.min(current + 1, sequence.length - 1)
      );
    }, 900);

    return () => window.clearTimeout(timer);
  }, [playing, stepIndex, sequence.length]);

  function getExplanation() {
    if (stepIndex === 0) {
      return `The disk head starts at track ${currentTrack}. The scheduler will now choose which request to service first.`;
    }

    const previous = previousTrack;
    const current = currentTrack;
    const distance = Math.abs(current - previous);
    const isRight = startDirection === 'right';

    if (algorithm === 'FCFS') {
      return `FCFS services requests in the order they arrived. The next request is track ${current}. The head moves ${distance} tracks from ${previous} to ${current}.`;
    }

    if (algorithm === 'SSTF') {
      const pending = [...requests];

      for (let i = 1; i < stepIndex; i++) {
        const index = pending.indexOf(sequence[i]);
        if (index !== -1) pending.splice(index, 1);
      }

      const distances = pending.map((track) => ({
        track,
        distance: Math.abs(track - previous)
      }));

      const minimum = distances.length
        ? Math.min(...distances.map((item) => item.distance))
        : distance;

      const comparison = distances
        .map((item) => `${item.track}: ${item.distance}`)
        .join(', ');

      return `SSTF compares the distance to every pending request (${comparison}). Track ${current} is selected because it is the nearest request, at ${distance} tracks away${distance === minimum ? '' : `; the calculated nearest distance is ${minimum}`}.`;
    }

    if (algorithm === 'SCAN') {
      const edge = isRight ? size - 1 : 0;
      const reversed = isRight ? current < previous : current > previous;

      if (current === edge) {
        return `The disk head has reached the physical ${isRight ? 'right' : 'left'} edge at track ${current}. SCAN reaches the boundary before reversing direction.`;
      }

      if (reversed) {
        return `The head has reversed direction after reaching the disk boundary. It now moves toward the remaining requests, from track ${previous} to ${current}.`;
      }

      return `SCAN continues in the ${isRight ? 'right' : 'left'} direction and services the next request at track ${current}.`;
    }

    if (algorithm === 'C-SCAN') {
      const wrapped = isRight
        ? previous === size - 1 && current === 0
        : previous === 0 && current === size - 1;

      if (wrapped) {
        return `The head reached the disk boundary and wrapped to the opposite end, from track ${previous} to ${current}. C-SCAN continues in the same direction instead of reversing.`;
      }

      const edge = isRight ? size - 1 : 0;

      if (current === edge) {
        return `The head moves to the physical ${isRight ? 'right' : 'left'} boundary at track ${current} before wrapping around the disk.`;
      }

      return `C-SCAN continues servicing requests in the ${isRight ? 'right' : 'left'} direction at track ${current}.`;
    }

    if (algorithm === 'LOOK') {
      const reversed = isRight ? current < previous : current > previous;

      if (reversed) {
        return `There are no more requests in the original direction. LOOK reverses at the last request instead of travelling to the physical disk boundary.`;
      }

      return `LOOK moves toward the next request at track ${current}. It will reverse only when there are no more requests in this direction.`;
    }

    if (algorithm === 'C-LOOK') {
      const wrapped = isRight ? current < previous : current > previous;

      if (wrapped) {
        return `The head has completed requests in its current direction. C-LOOK jumps to the first pending request at the opposite end of the request range and continues in the same direction.`;
      }

      return `C-LOOK services the next request at track ${current}, continuing in the ${isRight ? 'right' : 'left'} direction. It travels only as far as the last request, not the physical disk edge.`;
    }

    return `The disk head moves from track ${previous} to track ${current}, covering ${distance} tracks.`;
  }

  const movementSoFar = sequence
    .slice(1, stepIndex + 1)
    .reduce(
      (total, track, index) =>
        total + Math.abs(track - sequence[index]),
      0
    );

  const uniqueRequests = [...new Set(requests)];
  const completedTracks = sequence.slice(1, stepIndex + 1);
  const progress = sequence.length > 1
    ? (stepIndex / (sequence.length - 1)) * 100
    : 100;

  return (
    <section className="disk-viz-panel">

      <div className="disk-viz-heading">
        <div>
          <span className="disk-viz-eyebrow">LIVE SIMULATION</span>
          <h3>Disk Head Visualization</h3>
          <p>Watch how the disk head moves through the requested tracks.</p>
        </div>

        <span className="disk-viz-algorithm">
          {algorithm}
        </span>
      </div>

      {/* Current simulation values */}
      <div className="disk-viz-stats">
        <div>
          <span>Current Head</span>
          <strong>{currentTrack}</strong>
        </div>

        <div>
          <span>Moves Completed</span>
          <strong>{stepIndex} / {sequence.length - 1}</strong>
        </div>

        <div>
          <span>Movement So Far</span>
          <strong>{movementSoFar} tracks</strong>
        </div>

        <div>
          <span>Total Movement</span>
          <strong>{result.total_head_movement} tracks</strong>
        </div>
      </div>

      {/* Disk track diagram */}
      <div className="disk-viz-diagram">
        <div className="disk-viz-diagram-heading">
          <strong>Disk Track Map</strong>
          <span>Track range: 0–{size - 1}</span>
        </div>

        <svg
          className="disk-viz-svg"
          viewBox="0 0 900 155"
          role="img"
          aria-label={`Disk head currently at track ${currentTrack}`}
        >
          <defs>
            <marker
              id="disk-viz-arrow"
              markerWidth="8"
              markerHeight="8"
              refX="6"
              refY="3"
              orient="auto"
            >
              <path d="M0,0 L0,6 L7,3 z" fill="#60a5fa" />
            </marker>
          </defs>

          {/* Full disk track */}
          <line
            x1="45"
            y1="86"
            x2="855"
            y2="86"
            stroke="#475569"
            strokeWidth="5"
            strokeLinecap="round"
          />

          {/* Previous-to-current movement arrow */}
          {stepIndex > 0 && (
            <line
              x1={positionX(previousTrack)}
              y1="45"
              x2={positionX(currentTrack)}
              y2="45"
              stroke="#60a5fa"
              strokeWidth="3"
              markerEnd="url(#disk-viz-arrow)"
            />
          )}

          {/* Request positions */}
          {uniqueRequests.map((track) => (
            <circle
              key={track}
              cx={positionX(track)}
              cy="86"
              r="7"
              fill="#64748b"
              stroke="#cbd5e1"
              strokeWidth="1.5"
            />
          ))}

          {/* Initial head position marker */}
          <line
            x1={positionX(initialHead)}
            y1="70"
            x2={positionX(initialHead)}
            y2="103"
            stroke="#f59e0b"
            strokeWidth="2"
            strokeDasharray="3 3"
          />

          {/* Current head pointer */}
          <line
            x1={positionX(currentTrack)}
            y1="57"
            x2={positionX(currentTrack)}
            y2="108"
            stroke="#22c55e"
            strokeWidth="3"
          />

          <circle
            cx={positionX(currentTrack)}
            cy="86"
            r="11"
            fill="#22c55e"
            stroke="#dcfce7"
            strokeWidth="3"
          />

          <text
            x={Math.max(65, Math.min(835, positionX(currentTrack)))}
            y="23"
            fill="#86efac"
            textAnchor="middle"
            fontSize="15"
            fontWeight="bold"
          >
            HEAD: {currentTrack}
          </text>

          <text x="45" y="137" fill="#94a3b8" fontSize="13">
            0
          </text>

          <text
            x="855"
            y="137"
            fill="#94a3b8"
            fontSize="13"
            textAnchor="end"
          >
            {size - 1}
          </text>
        </svg>

        <div className="disk-viz-legend">
          <span><i className="legend-request"></i> Disk request</span>
          <span><i className="legend-head"></i> Current head</span>
          <span><i className="legend-start"></i> Initial head</span>
        </div>
      </div>

      {/* Explanation */}
      <div className="disk-viz-explanation">
        <div className="disk-viz-explanation-title">
          <span>WHY?</span>
          <strong>Algorithm Decision</strong>
        </div>

        <p>{getExplanation()}</p>
      </div>

      {/* Playback controls */}
      <div className="disk-viz-controls">
        <button
          type="button"
          onClick={() => {
            if (stepIndex >= sequence.length - 1) setStepIndex(0);
            setPlaying(true);
          }}
        >
          Play
        </button>

        <button
          type="button"
          className="disk-viz-secondary"
          onClick={() => setPlaying(false)}
          disabled={!playing}
        >
          Pause
        </button>

        <button
          type="button"
          className="disk-viz-secondary"
          onClick={() => {
            setPlaying(false);
            setStepIndex((current) =>
              Math.min(current + 1, sequence.length - 1)
            );
          }}
          disabled={stepIndex >= sequence.length - 1}
        >
          Next Step
        </button>

        <button
          type="button"
          className="disk-viz-secondary"
          onClick={() => {
            setPlaying(false);
            setStepIndex(0);
          }}
        >
          Reset
        </button>
      </div>

      {/* Progress bar */}
      <div className="disk-viz-progress">
        <div className="disk-viz-progress-label">
          <span>Simulation Progress</span>
          <strong>{Math.round(progress)}%</strong>
        </div>

        <div className="disk-viz-progress-track">
          <div style={{ width: `${progress}%` }} />
        </div>
      </div>

      {/* Seek sequence history */}
      <div className="disk-viz-history">
        <strong>Seek Sequence – Execution History</strong>

        <div className="disk-viz-sequence">
          {sequence.map((track, index) => (
            <button
              type="button"
              key={`${track}-${index}`}
              className={
                index === stepIndex
                  ? 'sequence-current'
                  : index < stepIndex
                    ? 'sequence-completed'
                    : ''
              }
              onClick={() => {
                setPlaying(false);
                setStepIndex(index);
              }}
              title={`Go to track ${track}`}
            >
              {track}
            </button>
          ))}
        </div>
      </div>

      {/* Request status */}
      <div className="disk-viz-requests">
        <strong>Original Disk Requests</strong>

        <div>
          {requests.map((track, index) => (
            <span
              key={`${track}-${index}`}
              className={
                completedTracks.includes(track)
                  ? 'request-serviced'
                  : ''
              }
            >
              {track}
            </span>
          ))}
        </div>
      </div>

    </section>
  );
}

export default DiskVisualization;
