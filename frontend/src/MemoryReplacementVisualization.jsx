import { useEffect, useState } from 'react';
import './MemoryReplacementVisualization.css';

function MemoryReplacementVisualization({
  result,
  algorithm,
  pageText,
  frameCount
}) {
  const steps = result.steps || [];
  const [stepIndex, setStepIndex] = useState(-1);
  const [playing, setPlaying] = useState(false);

  const pages = pageText
    .split(',')
    .map((value) => Number(value.trim()))
    .filter(Number.isFinite);

  const currentStep = stepIndex >= 0 ? steps[stepIndex] : null;
  const previousStep = stepIndex > 0 ? steps[stepIndex - 1] : null;

  const currentPage = currentStep?.page;
  const currentFrames = currentStep?.frames || [];
  const status = String(currentStep?.status || '');
  const isHit = status.toLowerCase().includes('hit');

  const replacedPage = currentStep?.replaced_page;
  const hasReplacement =
    replacedPage !== null && replacedPage !== undefined;

  const totalSteps = steps.length;
  const progress = totalSteps > 0
    ? ((stepIndex + 1) / totalSteps) * 100
    : 0;

  useEffect(() => {
    setStepIndex(-1);
    setPlaying(false);
  }, [result]);

  useEffect(() => {
    if (!playing) return undefined;

    if (stepIndex >= totalSteps - 1) {
      setPlaying(false);
      return undefined;
    }

    const timer = window.setTimeout(() => {
      setStepIndex((current) => Math.min(current + 1, totalSteps - 1));
    }, 1000);

    return () => window.clearTimeout(timer);
  }, [playing, stepIndex, totalSteps]);

  function getExplanation() {
    if (!currentStep) {
      return 'The page replacement simulation is ready. Select Next Step or Play to begin processing the page reference sequence.';
    }

    const page = currentPage;

    if (isHit) {
      return `Page ${page} is already present in one of the memory frames. The CPU can access it without loading it from secondary storage. Therefore, this is a PAGE HIT and no page replacement is required.`;
    }

    if (hasReplacement) {
      if (algorithm === 'fifo') {
        return `Page ${page} is not in memory, so a page fault occurs. All frames are occupied. FIFO replaces page ${replacedPage} because it is the page that has been in memory the longest (the earliest loaded page).`;
      }

      if (algorithm === 'lru') {
        return `Page ${page} is not in memory, so a page fault occurs. LRU replaces page ${replacedPage} because it is the page that was used least recently. Recently accessed pages are preferred to remain in memory.`;
      }

      if (algorithm === 'optimal') {
        return `Page ${page} is not in memory, so a page fault occurs. Optimal replaces page ${replacedPage} because its next use is farthest in the future, or it is not needed again. This minimizes future page faults for the known reference sequence.`;
      }

      return `Page ${page} caused a page fault. The simulator replaced page ${replacedPage} to make room in memory.`;
    }

    const freeFrames = Math.max(0, Number(frameCount) - currentFrames.length);

    if (freeFrames > 0) {
      return `Page ${page} is not currently in memory, so a page fault occurs. An empty frame is available. The page is loaded into a free frame; no existing page needs to be removed.`;
    }

    return `Page ${page} caused a page fault. The memory frames were updated by the ${String(algorithm).toUpperCase()} algorithm.`;
  }

  const faultCount = steps
    .slice(0, stepIndex + 1)
    .filter((item) => String(item.status).toLowerCase().includes('fault'))
    .length;

  const hitCount = steps
    .slice(0, stepIndex + 1)
    .filter((item) => String(item.status).toLowerCase().includes('hit'))
    .length;

  const slots = Array.from(
    { length: Math.max(1, Number(frameCount) || 1) },
    (_, index) => currentFrames[index] ?? null
  );

  return (
    <div className="memory-live">

      <div className="memory-live-heading">
        <div>
          <span className="memory-live-eyebrow">LIVE SIMULATION</span>
          <h4>Physical Memory Frames</h4>
          <p>Watch each page enter memory and see when a page is replaced.</p>
        </div>

        <span className="memory-live-algorithm">
          {String(algorithm).toUpperCase()}
        </span>
      </div>

      <div className="memory-live-stats">
        <div>
          <span>Current Page</span>
          <strong>{currentStep ? currentPage : '—'}</strong>
        </div>
        <div>
          <span>Page Faults</span>
          <strong>{faultCount}</strong>
        </div>
        <div>
          <span>Page Hits</span>
          <strong>{hitCount}</strong>
        </div>
        <div>
          <span>Step</span>
          <strong>{Math.max(0, stepIndex + 1)} / {totalSteps}</strong>
        </div>
      </div>

      <div className="memory-live-frames">
        <div className="memory-live-section-heading">
          <strong>Memory Frame Map</strong>
          <span>{slots.length} frame(s)</span>
        </div>

        <div className="memory-live-frame-grid">
          {slots.map((page, index) => {
            const changed = currentStep &&
              currentFrames[index] !== previousStep?.frames?.[index];

            return (
              <div
                key={index}
                className={`memory-live-frame ${
                  page === null ? 'empty' : 'occupied'
                } ${changed ? 'changed' : ''}`}
              >
                <span>Frame {index}</span>
                <strong>{page === null ? 'Empty' : `Page ${page}`}</strong>
                {changed && page !== null && (
                  <small>Updated</small>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {currentStep && (
        <div className={`memory-live-outcome ${isHit ? 'hit' : 'fault'}`}>
          <strong>{isHit ? 'PAGE HIT' : 'PAGE FAULT'}</strong>
          <span>
            {isHit
              ? `Page ${currentPage} was found in memory.`
              : hasReplacement
                ? `Page ${currentPage} loaded; page ${replacedPage} replaced.`
                : `Page ${currentPage} loaded into an available frame.`}
          </span>
        </div>
      )}

      <div className="memory-live-why">
        <span>WHY DID THIS HAPPEN?</span>
        <p>{getExplanation()}</p>
      </div>

      <div className="memory-live-controls">
        <button
          type="button"
          onClick={() => {
            if (stepIndex >= totalSteps - 1) setStepIndex(-1);
            setPlaying(true);
          }}
          disabled={totalSteps === 0 || playing}
        >
          Play
        </button>

        <button
          type="button"
          className="memory-live-secondary"
          onClick={() => setPlaying(false)}
          disabled={!playing}
        >
          Pause
        </button>

        <button
          type="button"
          className="memory-live-secondary"
          onClick={() => {
            setPlaying(false);
            setStepIndex((current) =>
              Math.min(current + 1, totalSteps - 1)
            );
          }}
          disabled={stepIndex >= totalSteps - 1}
        >
          Next Step
        </button>

        <button
          type="button"
          className="memory-live-secondary"
          onClick={() => {
            setPlaying(false);
            setStepIndex(-1);
          }}
        >
          Reset
        </button>
      </div>

      <div className="memory-live-progress">
        <div>
          <span>Simulation Progress</span>
          <strong>{Math.round(progress)}%</strong>
        </div>
        <div className="memory-live-progress-track">
          <div style={{ width: `${progress}%` }} />
        </div>
      </div>

      <div className="memory-live-history">
        <strong>Page Reference History</strong>
        <div>
          {pages.map((page, index) => (
            <button
              type="button"
              key={`${page}-${index}`}
              className={
                index === stepIndex
                  ? 'current'
                  : index < stepIndex
                    ? 'processed'
                    : ''
              }
              onClick={() => {
                setPlaying(false);
                setStepIndex(index);
              }}
            >
              {page}
            </button>
          ))}
        </div>
      </div>

    </div>
  );
}

export default MemoryReplacementVisualization;
