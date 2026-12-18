import { useEffect, useState } from 'react';
import './PagingVisualization.css';

function PagingVisualization({ result }) {
  const rows = result.page_table || [];

  const [step, setStep] = useState(-1);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    setStep(-1);
    setPlaying(false);
  }, [result]);

  useEffect(() => {
    if (!playing) return undefined;

    if (step >= rows.length - 1) {
      setPlaying(false);
      return undefined;
    }

    const timer = window.setTimeout(() => {
      setStep((current) => Math.min(current + 1, rows.length - 1));
    }, 1000);

    return () => window.clearTimeout(timer);
  }, [playing, step, rows.length]);

  const current = step >= 0 ? rows[step] : null;
  const progress = rows.length
    ? ((step + 1) / rows.length) * 100
    : 0;

  const processSize = Number(result.process_size || 0);
  const pageSize = Number(result.page_size || 0);
  const fragmentation = Number(result.internal_fragmentation || 0);

  function explanation() {
    if (!current) {
      return 'The process is divided into fixed-size logical pages. The page table records which physical memory frame stores each page. Press Play or Next Step to begin.';
    }

    let message =
      `Logical page ${current.page_number} is mapped to physical frame ${current.frame_number}. ` +
      'The operating system uses this mapping to locate the page in physical memory. ' +
      'Pages do not need to occupy consecutive physical frames.';

    if (step === rows.length - 1 && fragmentation > 0) {
      message += ` The final page has ${fragmentation} KB of unused space inside its allocated frame. This is internal fragmentation.`;
    }

    return message;
  }

  return (
    <section className="paging-live">

      <div className="paging-live-heading">
        <div>
          <span className="paging-eyebrow">LIVE SIMULATION</span>
          <h4>Logical-to-Physical Address Mapping</h4>
          <p>Watch each logical page get assigned to a physical frame.</p>
        </div>
        <span className="paging-badge">PAGING</span>
      </div>

      <div className="paging-stats">
        <div>
          <span>Process Size</span>
          <strong>{processSize} KB</strong>
        </div>
        <div>
          <span>Page Size</span>
          <strong>{pageSize} KB</strong>
        </div>
        <div>
          <span>Total Pages</span>
          <strong>{result.total_pages}</strong>
        </div>
        <div>
          <span>Internal Fragmentation</span>
          <strong>{fragmentation} KB</strong>
        </div>
      </div>

      <div className="paging-map">
        <div className="paging-map-title">
          <strong>Page Table Mapping</strong>
          <span>
            Step {Math.max(0, step + 1)} of {rows.length}
          </span>
        </div>

        <div className="paging-map-grid">
          {rows.map((row, index) => (
            <div
              className={`paging-map-card ${
                index === step ? 'paging-current' :
                index < step ? 'paging-completed' : ''
              }`}
              key={row.page_number}
            >
              <span>Logical Page</span>
              <strong>{row.page_number}</strong>
              <div className="paging-map-arrow">↓</div>
              <span>Physical Frame</span>
              <strong>{row.frame_number}</strong>
              {index === step && <small>Current mapping</small>}
            </div>
          ))}
        </div>
      </div>

      <div className="paging-live-why">
        <span>WHY DOES THIS HAPPEN?</span>
        <p>{explanation()}</p>
      </div>

      <div className="paging-controls">
        <button
          type="button"
          disabled={!rows.length || playing}
          onClick={() => {
            if (step >= rows.length - 1) setStep(-1);
            setPlaying(true);
          }}
        >
          Play
        </button>

        <button
          type="button"
          className="paging-secondary"
          disabled={!playing}
          onClick={() => setPlaying(false)}
        >
          Pause
        </button>

        <button
          type="button"
          className="paging-secondary"
          disabled={step >= rows.length - 1}
          onClick={() => {
            setPlaying(false);
            setStep((current) => Math.min(current + 1, rows.length - 1));
          }}
        >
          Next Step
        </button>

        <button
          type="button"
          className="paging-secondary"
          onClick={() => {
            setPlaying(false);
            setStep(-1);
          }}
        >
          Reset
        </button>
      </div>

      <div className="paging-progress">
        <div>
          <span>Mapping Progress</span>
          <strong>{Math.round(progress)}%</strong>
        </div>
        <div className="paging-progress-track">
          <div style={{ width: `${progress}%` }} />
        </div>
      </div>

    </section>
  );
}

export default PagingVisualization;
