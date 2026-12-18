
import { useEffect, useState } from 'react'
import './MemoryManagement.css'
import PagingVisualization from './PagingVisualization';
import MemoryReplacementVisualization from './MemoryReplacementVisualization';

const API_URL = 'http://127.0.0.1:5000'

async function apiRequest(endpoint, method = 'GET', body = null) {
  const response = await fetch(`${API_URL}${endpoint}`, {
    method,
    headers: { 'Content-Type': 'application/json' },
    ...(body ? { body: JSON.stringify(body) } : {})
  })

  const data = await response.json()

  if (!response.ok) {
    throw new Error(data.error || 'Request failed')
  }

  return data
}

function MemoryManagement() {
  const [algorithm, setAlgorithm] = useState('fifo')
  const [pages, setPages] = useState('1, 2, 3, 1, 4')
  const [frames, setFrames] = useState('3')
  const [replacementResult, setReplacementResult] = useState(null)

  const [totalMemory, setTotalMemory] = useState('1000')
  const [processId, setProcessId] = useState('')
  const [memorySize, setMemorySize] = useState('')
  const [releaseId, setReleaseId] = useState('')
  const [memoryStatus, setMemoryStatus] = useState(null)

  const [pagingId, setPagingId] = useState('P1')
  const [processSize, setProcessSize] = useState('350')
  const [pageSize, setPageSize] = useState('100')
  const [availableFrames, setAvailableFrames] = useState('5')
  const [frameNumbers, setFrameNumbers] = useState('0, 1, 2, 3')
  const [pagingResult, setPagingResult] = useState(null)

  const [error, setError] = useState('')
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)

  const refreshStatus = async () => {
    setAlgorithm('fifo')
    setPages('1, 2, 3, 1, 4')
    setFrames('3')
    setReplacementResult(null)

    setTotalMemory('1000')
    setProcessId('')
    setMemorySize('')
    setReleaseId('')

    setPagingId('P1')
    setProcessSize('350')
    setPageSize('100')
    setAvailableFrames('5')
    setFrameNumbers('0, 1, 2, 3')
    setPagingResult(null)

    setError('')
    setMessage('')

    try {
      const data = await apiRequest('/api/memory/status')
      setMemoryStatus(data)
      setMessage('Memory screen refreshed successfully.')
    } catch (err) {
      setMemoryStatus(null)
      setError(err.message || 'Unable to refresh memory status.')
    }
  }

  useEffect(() => {
    refreshStatus()
  }, [])

  const resetInputs = () => {
    setAlgorithm('fifo')
    setPages('')
    setFrames('')

    setTotalMemory('')
    setProcessId('')
    setMemorySize('')
    setReleaseId('')

    setPagingId('')
    setProcessSize('')
    setPageSize('')
    setAvailableFrames('')
    setFrameNumbers('')

    setReplacementResult(null)
    setPagingResult(null)
    setError('')
    setMessage('')
  }

  const showError = (err) => {
    setError(err.message || 'Something went wrong')
    setMessage('')
  }

  const runReplacement = async (e) => {
    e.preventDefault()
    setError('')
    setMessage('')
    setReplacementResult(null)

    const pageList = pages.split(',').map((value) => value.trim())

    if (!pages.trim() || pageList.some((value) => value === '' || !Number.isInteger(Number(value)))) {
      setError('Enter page numbers separated by commas, for example: 1, 2, 3, 1, 4')
      return
    }

    if (!Number.isInteger(Number(frames)) || Number(frames) <= 0) {
      setError('Number of frames must be greater than zero.')
      return
    }

    setLoading(true)

    try {
      const data = await apiRequest(
        `/api/memory/${algorithm}`,
        'POST',
        {
          pages: pageList.map(Number),
          frames: Number(frames)
        }
      )

      setReplacementResult(data)
      setMessage(`${data.algorithm} simulation completed successfully.`)
    } catch (err) {
      showError(err)
    } finally {
      setLoading(false)
    }
  }

  const allocateMemory = async (e) => {
    e.preventDefault()
    setError('')
    setMessage('')

    if (!processId.trim() || !totalMemory || !memorySize) {
      setError('Please fill in all allocation fields.')
      return
    }

    setLoading(true)

    try {
      const data = await apiRequest('/api/memory/allocate', 'POST', {
        total_memory: Number(totalMemory),
        process_id: processId.trim(),
        size: Number(memorySize)
      })

      setMessage(data.message)
      setProcessId('')
      setMemorySize('')
      await refreshStatus()
    } catch (err) {
      showError(err)
    } finally {
      setLoading(false)
    }
  }

  const deallocateMemory = async (e) => {
    e.preventDefault()
    setError('')
    setMessage('')

    if (!releaseId.trim()) {
      setError('Enter a Process ID to deallocate.')
      return
    }

    setLoading(true)

    try {
      const data = await apiRequest('/api/memory/deallocate', 'POST', {
        process_id: releaseId.trim()
      })

      setMessage(data.message)
      setReleaseId('')
      await refreshStatus()
    } catch (err) {
      showError(err)
    } finally {
      setLoading(false)
    }
  }

  const runPaging = async (e) => {
    e.preventDefault()
    setError('')
    setMessage('')
    setPagingResult(null)

    const frameList = frameNumbers.split(',').map((value) => value.trim())

    if (!pagingId.trim() || frameList.some((value) => value === '' || !Number.isInteger(Number(value)))) {
      setError('Enter a Process ID and valid comma-separated frame numbers.')
      return
    }

    if ([processSize, pageSize, availableFrames].some((value) =>
      !Number.isInteger(Number(value)) || Number(value) <= 0
    )) {
      setError('Process size, page size and available frames must be positive whole numbers.')
      return
    }

    setLoading(true)

    try {
      const data = await apiRequest('/api/memory/paging', 'POST', {
        process_id: pagingId.trim(),
        process_size: Number(processSize),
        page_size: Number(pageSize),
        available_frames: Number(availableFrames),
        frame_numbers: frameList.map(Number)
      })

      setPagingResult(data)
      setMessage(data.message)
    } catch (err) {
      showError(err)
    } finally {
      setLoading(false)
    }
  }

  return (
    <section className="memory-workspace" id="memory">
      <div className="memory-title">
        <div>
          <p className="panel-label">MEMORY OPERATIONS</p>
          <h2>Memory Management</h2>
          <p>Simulate page replacement, memory allocation and paging.</p>
        </div>
        <div className="memory-actions">
          <button type="button" className="memory-button secondary"
            onClick={refreshStatus}>
            Refresh
          </button>
          <button type="button" className="memory-button danger"
            onClick={resetInputs}>
            Reset Inputs
          </button>
        </div>
      </div>

      {error && <div className="memory-alert error">{error}</div>}
      {message && <div className="memory-alert success">{message}</div>}

      <div className="memory-panel">
        <p className="panel-label">PAGE REPLACEMENT</p>
        <h3>Page Replacement Algorithms</h3>

        <form onSubmit={runReplacement}>
          <div className="memory-form-grid">
            <div className="form-field">
              <label>Algorithm</label>
              <select value={algorithm} onChange={(e) => {
                setAlgorithm(e.target.value)
                setReplacementResult(null)
              }}>
                <option value="fifo">FIFO</option>
                <option value="lru">LRU</option>
                <option value="optimal">Optimal</option>
              </select>
            </div>

            <div className="form-field">
              <label>Number of Frames</label>
              <input type="number" min="1" value={frames}
                onChange={(e) => setFrames(e.target.value)} />
            </div>

            <div className="form-field memory-wide">
              <label>Page Reference Sequence</label>
              <input value={pages} onChange={(e) => setPages(e.target.value)}
                placeholder="Example: 1, 2, 3, 1, 4" />
            </div>
          </div>

          <button className="memory-button" disabled={loading}>
            {loading ? 'Processing...' : 'Run Algorithm'}
          </button>
        </form>

        {replacementResult && (
          <div className="memory-results">
            <div className="memory-result-cards">
              <div>
                <span>Page Faults</span>
                <strong>{replacementResult.page_faults}</strong>
              </div>
              <div>
                <span>Page Hits</span>
                <strong>{replacementResult.page_hits}</strong>
              </div>
            </div>

            {replacementResult.steps && (
              <MemoryReplacementVisualization
                result={replacementResult}
                algorithm={algorithm}
                pageText={pages}
                frameCount={frames}
              />
            )}
          </div>
        )}
      </div>

      <div className="memory-panel">
        <p className="panel-label">CONTIGUOUS MEMORY</p>
        <h3>Memory Allocation</h3>

        <form onSubmit={allocateMemory}>
          <div className="memory-form-grid">
            <div className="form-field">
              <label>Total Memory (KB)</label>
              <input type="number" min="1" value={totalMemory}
                onChange={(e) => setTotalMemory(e.target.value)} />
            </div>
            <div className="form-field">
              <label>Process ID</label>
              <input value={processId} onChange={(e) => setProcessId(e.target.value)}
                placeholder="Example: P1" />
            </div>
            <div className="form-field">
              <label>Memory Size (KB)</label>
              <input type="number" min="1" value={memorySize}
                onChange={(e) => setMemorySize(e.target.value)} />
            </div>
          </div>
          <button className="memory-button" disabled={loading}>Allocate Memory</button>
        </form>

        <h4>Deallocate Memory</h4>
        <form onSubmit={deallocateMemory} className="memory-inline-form">
          <div className="form-field">
            <label>Process ID</label>
            <input value={releaseId} onChange={(e) => setReleaseId(e.target.value)}
              placeholder="Example: P1" />
          </div>
          <button className="memory-button danger" disabled={loading}>
            Deallocate
          </button>
        </form>

        <h4>Memory Status</h4>
        {memoryStatus ? (
          <>
            <div className="memory-result-cards">
              <div><span>Total Memory</span><strong>{memoryStatus.total_memory} KB</strong></div>
              <div><span>Used Memory</span><strong>{memoryStatus.used_memory} KB</strong></div>
              <div><span>Free Memory</span><strong>{memoryStatus.free_memory} KB</strong></div>
            </div>
            <div className="memory-bar">
              <div style={{
                width: `${memoryStatus.total_memory ? memoryStatus.used_memory / memoryStatus.total_memory * 100 : 0}%`
              }} />
            </div>
            <div className="table-wrapper">
              <table className="process-table">
                <thead><tr><th>Process ID</th><th>Allocated Memory</th></tr></thead>
                <tbody>
                  {Object.entries(memoryStatus.allocations).length === 0 ? (
                    <tr><td colSpan="2">No allocated processes.</td></tr>
                  ) : Object.entries(memoryStatus.allocations).map(([id, size]) => (
                    <tr key={id}><td>{id}</td><td>{size} KB</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        ) : (
          <p className="memory-note">Memory has not been initialized. Allocate memory to start.</p>
        )}
      </div>

      <div className="memory-panel">
        <p className="panel-label">PAGING</p>
        <h3>Paging Simulation</h3>

        <form onSubmit={runPaging}>
          <div className="memory-form-grid">
            <div className="form-field">
              <label>Process ID</label>
              <input value={pagingId} onChange={(e) => setPagingId(e.target.value)} />
            </div>
            <div className="form-field">
              <label>Process Size (KB)</label>
              <input type="number" min="1" value={processSize}
                onChange={(e) => setProcessSize(e.target.value)} />
            </div>
            <div className="form-field">
              <label>Page Size (KB)</label>
              <input type="number" min="1" value={pageSize}
                onChange={(e) => setPageSize(e.target.value)} />
            </div>
            <div className="form-field">
              <label>Available Frames</label>
              <input type="number" min="1" value={availableFrames}
                onChange={(e) => setAvailableFrames(e.target.value)} />
            </div>
            <div className="form-field memory-wide">
              <label>Frame Numbers (comma-separated)</label>
              <input value={frameNumbers}
                onChange={(e) => setFrameNumbers(e.target.value)}
                placeholder="Example: 0, 1, 2, 3" />
            </div>
          </div>
          <button className="memory-button" disabled={loading}>
            Run Paging
          </button>
        </form>

        {pagingResult && (
          <div className="memory-results">
            <div className="memory-result-cards">
              <div><span>Total Pages</span><strong>{pagingResult.total_pages}</strong></div>
              <div><span>Allocated Frames</span><strong>{pagingResult.allocated_frames}</strong></div>
              <div><span>Internal Fragmentation</span><strong>{pagingResult.internal_fragmentation} KB</strong></div>
            </div>

            <PagingVisualization result={pagingResult} />
          </div>
        )}
      </div>
    </section>
  )
}

export default MemoryManagement
