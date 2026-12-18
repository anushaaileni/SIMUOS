import './InterruptVisualization.css';

function InterruptVisualization({ status, actionResult }) {
  const pending = status?.pending_interrupts || [];
  const handled = status?.handled_interrupts || [];

  const nextInterrupt = pending[0] || null;
  const recentlyHandled = actionResult?.handled_interrupt || null;
  const recentlyGenerated = actionResult?.interrupt || null;

  function explanation() {
    if (recentlyHandled) {
      const samePriorityOlder = handled.find(
        (item) =>
          item.priority === recentlyHandled.priority &&
          item.interrupt_id !== recentlyHandled.interrupt_id
      );

      return `The system selected ${recentlyHandled.interrupt_id} and handled it. Its priority was ${recentlyHandled.priority} out of 10. Higher priority numbers are selected first. When priorities are equal, the earliest generated interrupt is selected first.`;
    }

    if (recentlyGenerated) {
      return `${recentlyGenerated.interrupt_id} was generated and added to the pending queue with priority ${recentlyGenerated.priority}. The queue is ordered so that the highest-priority interrupt is handled next.`;
    }

    if (!nextInterrupt) {
      return 'There are no pending interrupts. Generate an interrupt to add an item to the priority queue.';
    }

    return `${nextInterrupt.interrupt_id} is next because it has the highest priority among pending interrupts. Your backend selects the earliest generated interrupt first when multiple interrupts have the same priority.`;
  }

  return (
    <section className="interrupt-visualization">
      <div className="interrupt-viz-heading">
        <div>
          <span className="interrupt-viz-eyebrow">LIVE OS VISUALIZATION</span>
          <h3>Interrupt Priority Queue</h3>
          <p>Interrupts are ordered by priority before CPU handling.</p>
        </div>

        <span className="interrupt-viz-badge">
          {pending.length} PENDING
        </span>
      </div>

      <div className="interrupt-viz-summary">
        <div>
          <span>Next to Handle</span>
          <strong>{nextInterrupt?.interrupt_id || 'None'}</strong>
        </div>
        <div>
          <span>Highest Priority</span>
          <strong>{nextInterrupt?.priority ?? '—'}</strong>
        </div>
        <div>
          <span>Pending Queue</span>
          <strong>{pending.length}</strong>
        </div>
        <div>
          <span>Handled</span>
          <strong>{handled.length}</strong>
        </div>
      </div>

      <div className="interrupt-viz-queue">
        <div className="interrupt-viz-section-title">
          <strong>Pending Queue – Handling Order</strong>
          <span>Top = handled first</span>
        </div>

        {pending.length === 0 ? (
          <div className="interrupt-viz-empty">
            No pending interrupts. Generate an interrupt to populate this queue.
          </div>
        ) : (
          <div className="interrupt-viz-list">
            {pending.map((item, index) => (
              <div
                key={item.interrupt_id}
                className={`interrupt-viz-item ${
                  index === 0 ? 'next' : ''
                }`}
              >
                <div className="interrupt-viz-rank">
                  {index === 0 ? 'NEXT' : `#${index + 1}`}
                </div>

                <div className="interrupt-viz-item-main">
                  <div className="interrupt-viz-item-heading">
                    <strong>{item.interrupt_id}</strong>
                    <span>{item.source} · {item.interrupt_type}</span>
                  </div>

                  <div className="interrupt-viz-priority-track">
                    <div
                      style={{ width: `${item.priority * 10}%` }}
                    />
                  </div>
                </div>

                <div className="interrupt-viz-priority">
                  <strong>{item.priority}</strong>
                  <span>/ 10</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="interrupt-viz-why">
        <span>WHY THIS INTERRUPT?</span>
        <p>{explanation()}</p>
      </div>

      {recentlyHandled && (
        <div className="interrupt-viz-event handled">
          <span>JUST HANDLED</span>
          <strong>
            {recentlyHandled.interrupt_id} · Priority {recentlyHandled.priority}
          </strong>
          <p>
            {recentlyHandled.source} · {recentlyHandled.interrupt_type}
          </p>
        </div>
      )}

      <div className="interrupt-viz-history">
        <strong>Handled Interrupt History</strong>

        {handled.length === 0 ? (
          <p>No interrupts have been handled yet.</p>
        ) : (
          <div>
            {handled.map((item, index) => (
              <span key={item.interrupt_id}>
                {index + 1}. {item.interrupt_id} (Priority {item.priority})
              </span>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

export default InterruptVisualization;
