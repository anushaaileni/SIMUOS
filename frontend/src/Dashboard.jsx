import { useSimulation } from './SimulationContext'
import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
//import { useEffect, useState } from 'react'
import './App.css'
import MemoryManagement from './MemoryManagement'
import ResourceManagement from './ResourceManagement';
import EventHistory from './EventHistory';
// CPU Scheduling Algorithms
function calculateSchedule(processes, algorithm, quantum) {
  if (processes.length === 0) return []

  const pending = processes.map((p) => ({
    ...p,
    remaining: p.burst
  }))

  const result = []
  let time = 0

  const addSegment = (process, duration) => {
    result.push({
      id: process.id,
      start: time,
      end: time + duration
    })
    time += duration
  }

  // FCFS
  if (algorithm === 'FCFS') {
    pending.sort((a, b) => a.arrival - b.arrival)

    pending.forEach((p) => {
      if (time < p.arrival) time = p.arrival
      addSegment(p, p.burst)
    })
  }

  // Non-preemptive SJF and Priority
  if (algorithm === 'SJF' || algorithm === 'Priority') {
    const remaining = [...pending]

    while (remaining.length > 0) {
      const available = remaining.filter((p) => p.arrival <= time)

      if (available.length === 0) {
        time = Math.min(...remaining.map((p) => p.arrival))
        continue
      }

      available.sort((a, b) => {
        if (algorithm === 'SJF') {
          return a.burst - b.burst || a.arrival - b.arrival
        }

        return a.priority - b.priority || a.arrival - b.arrival
      })

      const selected = available[0]
      addSegment(selected, selected.burst)

      remaining.splice(
        remaining.findIndex((p) => p.id === selected.id),
        1
      )
    }
  }

  // Round Robin
  if (algorithm === 'Round Robin') {
    const remaining = [...pending].sort((a, b) => a.arrival - b.arrival)
    const queue = []
    let index = 0

    while (index < remaining.length || queue.length > 0) {
      if (queue.length === 0 && index < remaining.length) {
        if (time < remaining[index].arrival) {
          time = remaining[index].arrival
        }
      }

      while (
        index < remaining.length &&
        remaining[index].arrival <= time
      ) {
        queue.push(remaining[index])
        index++
      }

      const current = queue.shift()
      if (!current) continue

      const duration = Math.min(quantum, current.remaining)

      addSegment(current, duration)
      current.remaining -= duration

      while (
        index < remaining.length &&
        remaining[index].arrival <= time
      ) {
        queue.push(remaining[index])
        index++
      }

      if (current.remaining > 0) {
        queue.push(current)
      }
    }
  }

  return result
}

// Calculate performance metrics
function calculateMetrics(processes, schedule) {
  if (processes.length === 0 || schedule.length === 0) {
    return { rows: [], averageTAT: 0, averageWT: 0 }
  }

  const completionTimes = {}

  schedule.forEach((segment) => {
    completionTimes[segment.id] = segment.end
  })

  const rows = processes.map((process) => {
    const completion = completionTimes[process.id]
    const turnaround = completion - process.arrival
    const waiting = turnaround - process.burst

    return {
      id: process.id,
      completion,
      turnaround,
      waiting
    }
  })

  const totalTAT = rows.reduce((sum, p) => sum + p.turnaround, 0)
  const totalWT = rows.reduce((sum, p) => sum + p.waiting, 0)

  return {
    rows,
    averageTAT: totalTAT / rows.length,
    averageWT: totalWT / rows.length
  }
}

async function recordEvent(module, action, message) {
  try {
    const response = await fetch('http://127.0.0.1:5000/api/events/record', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ module, action, message })
    })
    if (!response.ok) console.error('Event recording failed')
  } catch (error) {
    console.error('Event recording failed:', error)
  }
}

function App() {
  const { pathname } = useLocation()
  const [dashboardMemory, setDashboardMemory] = useState(0)

useEffect(() => {
  const fetchMemory = async () => {
    try {
      const response = await fetch('http://127.0.0.1:5000/api/memory/status')
      const data = await response.json()
      setDashboardMemory(data.used_memory || 0)
    } catch (error) {
      console.error('Memory status error:', error)
    }
  }

  fetchMemory()
  const interval = setInterval(fetchMemory, 3000)

  return () => clearInterval(interval)
}, [])
const isDashboard = pathname === '/'
const isProcessPage = pathname === '/processes'
const isCPUPage = pathname === '/cpu'
const isMetricsPage = pathname === '/metrics'
const isMemoryPage = pathname === '/memory'
  const {
    processes,
    setProcesses,
    algorithm,
    setAlgorithm,
    timeQuantum,
    setTimeQuantum,
    schedule,
    setSchedule,
    simulationStarted,
    setSimulationStarted,
    currentTime,
    setCurrentTime,
    isPlaying,
    setIsPlaying
  } = useSimulation()
 
  const [processId, setProcessId] = useState('')
  const [arrivalTime, setArrivalTime] = useState('')
  const [burstTime, setBurstTime] = useState('')
  const [priority, setPriority] = useState('1')
  const [error, setError] = useState('')

 
  // Add process
  const addProcess = (e) => {
    e.preventDefault()
    setError('')

    if (!processId.trim() || arrivalTime === '' || burstTime === '') {
      setError('Please fill in all required fields.')
      return
    }

    if (processes.some((p) => p.id === processId.trim())) {
      setError('This Process ID already exists.')
      return
    }

    if (
      Number(arrivalTime) < 0 ||
      Number(burstTime) <= 0 ||
      Number(priority) <= 0
    ) {
      setError(
        'Arrival time cannot be negative. Burst time and priority must be greater than zero.'
      )
      return
    }

    const newProcess = {
      id: processId.trim(),
      arrival: Number(arrivalTime),
      burst: Number(burstTime),
      priority: Number(priority),
      status: 'Waiting'
    }

    setProcesses((previous) => [...previous, newProcess])
    setSchedule([])
    setSimulationStarted(false)
    setIsPlaying(false)
    setCurrentTime(0)

    setProcessId('')
    setArrivalTime('')
    setBurstTime('')
    setPriority('1')
    recordEvent('Process Management', 'Process Created',
      `Process ${newProcess.id} created`)
  }

  // Delete process
  const deleteProcess = (id) => {
    setProcesses((previous) =>
      previous.filter((process) => process.id !== id)
    )

    setSchedule([])
    setSimulationStarted(false)
    setIsPlaying(false)
    setCurrentTime(0)
    recordEvent('Process Management', 'Process Deleted',
      `Process ${id} deleted`)
  }

  // Start simulation
  const startSimulation = () => {
    if (processes.length === 0) {
      setError('Please add at least one process.')
      return
    }

    if (algorithm === 'Round Robin' && timeQuantum <= 0) {
      setError('Time quantum must be greater than zero.')
      return
    }

    setError('')

    const result = calculateSchedule(
      processes,
      algorithm,
      timeQuantum
    )

    setSchedule(result)
    setSimulationStarted(true)
    setCurrentTime(result.length > 0 ? result[0].start : 0)
    setIsPlaying(false)
    recordEvent('CPU Scheduling', 'Simulation Started',
      `${algorithm} scheduling started`)
  }

  // Performance metrics
  const metrics = calculateMetrics(processes, schedule)

  // Automatically advance the CPU simulation during playback.
  const firstTime = schedule.length > 0 ? schedule[0].start : 0
  const finalTime = schedule.length > 0
    ? schedule[schedule.length - 1].end
    : 0

  useEffect(() => {
    if (!isPlaying || !simulationStarted || schedule.length === 0) {
      return undefined
    }

    if (currentTime >= finalTime) {
      setIsPlaying(false)
      return undefined
    }

    const timer = window.setTimeout(() => {
      setCurrentTime((time) => Math.min(time + 1, finalTime))
    }, 900)

    return () => window.clearTimeout(timer)
  }, [isPlaying, simulationStarted, schedule, currentTime, finalTime])

  // Find the process currently using the CPU.
  const activeSegment = schedule.find(
    (item) => currentTime >= item.start && currentTime < item.end
  )
  const activeTasks = simulationStarted
  ? schedule.filter(
      (item) => currentTime >= item.start && currentTime < item.end
    ).length
  : 0

  // Calculate the completion time of every process.
  const completionTimes = {}
  schedule.forEach((item) => {
    completionTimes[item.id] = item.end
  })

  // Convert gaps in the schedule into visible CPU idle periods.
  const visualSegments = []
  if (schedule.length > 0) {
    let cursor = firstTime

    schedule.forEach((item) => {
      if (item.start > cursor) {
        visualSegments.push({
          id: 'IDLE',
          start: cursor,
          end: item.start,
          idle: true
        })
      }

      visualSegments.push({ ...item, idle: false })
      cursor = item.end
    })
  }

  // Determine each process state at the current simulation time.
  const getProcessState = (process) => {
    if (completionTimes[process.id] !== undefined &&
        currentTime >= completionTimes[process.id]) {
      return 'Completed'
    }

    if (process.arrival > currentTime) {
      return 'Not Arrived'
    }

    if (activeSegment && activeSegment.id === process.id) {
      return 'Running'
    }

    return 'Ready'
  }

  // Explain why the scheduler selected the current process.
  const getCpuExplanation = () => {
    if (!simulationStarted || schedule.length === 0) {
      return 'Add processes and prepare a simulation to see CPU scheduling decisions.'
    }

   if (!activeSegment) {
  const upcoming = schedule.find((item) => item.start > currentTime)

  if (upcoming) {
    return `The CPU is idle because the next scheduled execution is ${upcoming.id} at time ${upcoming.start}. The required process has not started yet.`
  }

  return 'All scheduled CPU work has finished. Every process has completed.'
}

    const decisionTime = activeSegment.start
    const alreadyCompleted = new Set(
      schedule
        .filter((item) => item.end <= decisionTime)
        .map((item) => item.id)
    )

    const readyProcesses = processes.filter(
      (process) =>
        process.arrival <= decisionTime &&
        !alreadyCompleted.has(process.id)
    )

    const selected = processes.find(
      (process) => process.id === activeSegment.id
    )

    if (!selected) {
      return `Process ${activeSegment.id} is executing.`
    }

    if (algorithm === 'FCFS') {
      const ordered = [...readyProcesses].sort(
        (a, b) => a.arrival - b.arrival
      )
      const first = ordered[0]

      return `FCFS selects ${selected.id} because it has the earliest arrival among the ready processes. ${first ? `Its arrival time is ${first.arrival}.` : ''} FCFS follows arrival order rather than burst length or priority.`
    }

    if (algorithm === 'SJF') {
      const ordered = [...readyProcesses].sort(
        (a, b) => a.burst - b.burst || a.arrival - b.arrival
      )
      const shortest = ordered[0]

      return `SJF selects ${selected.id} because it has the shortest burst time among the processes ready at time ${decisionTime}. ${shortest ? `The shortest available burst is ${shortest.burst} time units.` : ''} This is non-preemptive SJF, so the selected process runs until its CPU burst finishes.`
    }

    if (algorithm === 'Priority') {
      const ordered = [...readyProcesses].sort(
        (a, b) => a.priority - b.priority || a.arrival - b.arrival
      )
      const highest = ordered[0]

      return `Priority Scheduling selects ${selected.id} based on priority. In this SIMUOS implementation, a smaller priority number means higher priority. ${highest ? `The best available priority is ${highest.priority}.` : ''} This implementation is non-preemptive.`
    }

    if (algorithm === 'Round Robin') {
      const duration = activeSegment.end - activeSegment.start

      return `Round Robin selects ${selected.id} from the front of the ready queue. It receives up to ${timeQuantum} time units in this turn. This execution segment lasts ${duration} time units. If the process still has work remaining, it returns to the end of the ready queue.`
    }

    return `Process ${selected.id} was selected and is using the CPU.`
  }

  const timelineDuration = Math.max(1, finalTime - firstTime)
  const elapsedTime = Math.min(
    Math.max(currentTime - firstTime, 0),
    timelineDuration
  )
  const playbackProgress = (elapsedTime / timelineDuration) * 100

  const cpuStatus = !simulationStarted
    ? 'Idle'
    : currentTime >= finalTime
      ? 'Completed'
      : isPlaying
        ? 'Running'
        : 'Paused'

  return (
    <div className="app">

      {/* Sidebar */}
      <aside className="sidebar">
        <div className="logo">
          <span className="logo-mark">S</span>
          <div>
            <h2>SIMUOS</h2>
            <p>OS Simulator</p>
          </div>
        </div>

        <p className="nav-heading">WORKSPACE</p>

       <nav>
  <Link className={`nav-link ${pathname === '/' ? 'active' : ''}`} to="/">
    Dashboard
  </Link>

  <Link className={`nav-link ${pathname === '/processes' ? 'active' : ''}`} to="/processes">
    Process Management
  </Link>

  <Link className={`nav-link ${pathname === '/cpu' ? 'active' : ''}`} to="/cpu">
    CPU Scheduling
  </Link>

  <Link className={`nav-link ${pathname === '/metrics' ? 'active' : ''}`} to="/metrics">
    Performance Metrics
  </Link>

  <Link className={`nav-link ${pathname === '/memory' ? 'active' : ''}`} to="/memory">
    Memory Management
  </Link>

  <Link className="nav-link" to="/resources">Resource Management</Link>
  <Link className="nav-link" to="/deadlock">Deadlock Handling</Link>
  <Link className="nav-link" to="/io">I/O Management</Link>
  <Link className="nav-link" to="/interrupts">Interrupt Management</Link>
</nav>
        <div className="sidebar-footer">
          <span className="status-dot"></span>
          System ready
        </div>
      </aside>

      {/* Main Dashboard */}
      <main className="main-content" id="dashboard">

        <header className="topbar">
          <div>
            <p className="breadcrumb">SIMUOS / Workspace</p>
            <h1>OPERATING SYSTEM SIMULATION</h1>
          </div>

          <div className="topbar-right">
            <span className="live-indicator"></span>
            Simulation environment
          </div>
        </header>

        {/* Welcome */}
        
          {isDashboard && (
  <section className="welcome-section">
          <div>
            <p className="eyebrow">OPERATING SYSTEM SIMULATION</p>
            <h2>System Overview</h2>
            <p>Behind every click, an operating system makes it happen.</p>
          </div>
        </section>
        )}
        

        {isDashboard && (
          <section className="dashboard-quote">
            <h3>“Behind every click, an operating system makes it happen.”</h3>
            <p>Monitor and simulate core operating system operations.</p>
          </section>
        )}

        {/* Statistics */}

          {isDashboard && (
  <section className="stats-grid">
          <div className="stat-card">
            <p>Total Processes</p>
            <h2>{processes.length}</h2>
            <span>Processes created</span>
          </div>

          <div className="stat-card">
            <p>CPU Utilization</p>
            <h2>
  {schedule.length > 0
    ? `${Math.round(
        (schedule.reduce((total, item) =>
          total + (item.end - item.start), 0) /
          Math.max(schedule[schedule.length - 1].end, 1)
        ) * 100
      )}%`
    : '0%'}
</h2>
<span>CPU scheduling utilization</span>
          </div>

          <div className="stat-card">
            <p>Memory Usage</p>
            <h2>{dashboardMemory} KB</h2>
            <span>Allocated memory</span>
          </div>

          <div className="stat-card">
  <p>Active Tasks</p>
  <h2>{activeTasks}</h2>
  <span>Currently running processes</span>
</div>
        </section>
         )}
        {/* CPU Workspace */}

        
{isCPUPage && (
  <section className="workspace-grid">
          <div className="panel cpu-panel" id="cpu">
            <div className="panel-heading">
              <div>
                <p className="panel-label">PROCESSOR</p>
                <h3>CPU Scheduling</h3>
              </div>

              <span className="panel-tag">
                {simulationStarted ? 'Completed' : 'Ready'}
              </span>
            </div>

            {/* Algorithm selection */}
            <div className="scheduler-settings">
              <div className="form-field">
                <label htmlFor="algorithm">
                  Select Scheduling Algorithm
                </label>

                <select
                  id="algorithm"
                  value={algorithm}
                  onChange={(e) => {
                    setAlgorithm(e.target.value)
                    setSchedule([])
                    setSimulationStarted(false)
                  }}
                >
                  <option value="FCFS">FCFS - First Come First Serve</option>
                  <option value="SJF">SJF - Shortest Job First</option>
                  <option value="Priority">Priority Scheduling</option>
                  <option value="Round Robin">Round Robin</option>
                </select>
              </div>

              {algorithm === 'Round Robin' && (
                <div className="form-field quantum-field">
                  <label htmlFor="quantum">Time Quantum</label>

                  <input
                    id="quantum"
                    type="number"
                    min="1"
                    value={timeQuantum}
                    onChange={(e) => {
                      setTimeQuantum(Math.max(1, Number(e.target.value)))
                      setSchedule([])
                      setSimulationStarted(false)
                    }}
                  />
                </div>
              )}
            </div>

            <div className="selected-algorithm">
              <span>Selected Algorithm</span>
              <strong>{algorithm}</strong>

              {algorithm === 'Round Robin' && (
                <span className="quantum-info">
                  Time Quantum: {timeQuantum}
                </span>
              )}
            </div>

            {/* Live CPU Simulation and Gantt Chart */}
            {simulationStarted && schedule.length > 0 && (
              <div className="gantt-section cpu-live-section">
                <h4>Live CPU Execution</h4>

                <div className="cpu-live-topline">
                  <div>
                    <span>CPU Clock</span>
                    <strong>{currentTime} units</strong>
                  </div>
                  <div>
                    <span>CPU Status</span>
                    <strong className={`cpu-live-status ${cpuStatus.toLowerCase()}`}>
                      {cpuStatus}
                    </strong>
                  </div>
                  <div>
                    <span>Current Process</span>
                    <strong>{activeSegment ? activeSegment.id : 'None'}</strong>
                  </div>
                </div>

                <h4>Live Gantt Chart</h4>

                <div className="cpu-live-gantt-scroll">
                  <div className="cpu-live-gantt">
                    {visualSegments.map((item, index) => {
                      const isCurrent =
                        !item.idle &&
                        currentTime >= item.start &&
                        currentTime < item.end

                      const isDone = item.end <= currentTime

                      return (
                        <div
                          key={`${item.id}-${index}`}
                          className={`cpu-live-segment ${
                            item.idle
                              ? 'idle'
                              : isCurrent
                                ? 'active'
                                : isDone
                                  ? 'done'
                                  : 'upcoming'
                          }`}
                          style={{
                            flex: `${item.end - item.start} 1 0%`
                          }}
                        >
                          <strong>{item.id}</strong>
                          <span>{item.start}–{item.end}</span>
                        </div>
                      )
                    })}

                    <div
                      className="cpu-live-indicator"
                      style={{ left: `${playbackProgress}%` }}
                    >
                      <span>{currentTime}</span>
                    </div>
                  </div>
                </div>

                <div className="cpu-live-timeline-labels">
                  <span>Start: {firstTime}</span>
                  <span>Current: {currentTime}</span>
                  <span>End: {finalTime}</span>
                </div>

                <div className="cpu-live-progress">
                  <div className="cpu-live-progress-label">
                    <span>Execution Progress</span>
                    <strong>{Math.round(playbackProgress)}%</strong>
                  </div>
                  <div className="cpu-live-progress-track">
                    <div style={{ width: `${playbackProgress}%` }} />
                  </div>
                </div>

                <div className="cpu-live-lower-grid">
                  <div className="cpu-live-state-panel">
                    <h4>Live Process States</h4>

                    {processes.map((process) => {
                      const state = getProcessState(process)

                      return (
                        <div className="cpu-live-process-row" key={process.id}>
                          <strong>{process.id}</strong>
                          <span>{state}</span>
                          <small>Arrival: {process.arrival} | Burst: {process.burst}</small>
                        </div>
                      )
                    })}
                  </div>

                  <div className="cpu-live-why">
                    <span>WHY THIS DECISION?</span>
                    <h4>Scheduler Explanation</h4>
                    <p>{getCpuExplanation()}</p>
                  </div>
                </div>

                <div className="cpu-live-history">
                  <h4>Execution Event History</h4>

                  {schedule.map((item, index) => {
                    const eventState = item.end <= currentTime
                      ? 'Completed'
                      : currentTime >= item.start
                        ? 'Running'
                        : 'Upcoming'

                    return (
                      <div
                        className={`cpu-live-event ${eventState.toLowerCase()}`}
                        key={`${item.id}-${index}`}
                      >
                        <span>Step {index + 1}</span>
                        <strong>{item.id}</strong>
                        <span>Time {item.start}–{item.end}</span>
                        <span>{eventState}</span>
                      </div>
                    )
                  })}
                </div>
              </div>
            )}

            {!simulationStarted && (
              <div className="empty-state">
                <div className="empty-symbol">CPU</div>
                <h4>Ready for simulation</h4>
                <p>
                  Add processes and select an algorithm to prepare
                  your simulation.
                </p>
              </div>
            )}
          </div>

          {/* Simulation Controls */}
          <div className="panel control-panel">
            <p className="panel-label">SIMULATION</p>
            <h3>Controls</h3>

            <div className="control-buttons">
              <button
                className="primary-button"
                onClick={startSimulation}
              >
                Start / Prepare
              </button>

              <button
                className="secondary-button"
                onClick={() => {
                  if (currentTime >= finalTime && schedule.length > 0) {
                    setCurrentTime(firstTime)
                  }
                  setIsPlaying(true)
                }}
                disabled={!simulationStarted || isPlaying || currentTime < finalTime && currentTime === finalTime}
              >
                Play / Resume
              </button>

              <button
                className="secondary-button"
                onClick={() => setIsPlaying(false)}
                disabled={!isPlaying}
              >
                Pause
              </button>

              <button
                className="secondary-button"
                onClick={() => {
                  setIsPlaying(false)
                  setCurrentTime((time) =>
                    Math.min(time + 1, finalTime)
                  )
                }}
                disabled={!simulationStarted || currentTime >= finalTime}
              >
                Next Step
              </button>

              <button
                className="secondary-button"
                onClick={() => {
                  setIsPlaying(false)
                  setCurrentTime(firstTime)
                }}
                disabled={!simulationStarted}
              >
                Reset
              </button>
            </div>

            <div className="simulation-info">
              <div>
                <span>Status</span>
                <strong>{cpuStatus}</strong>
              </div>

              <div>
                <span>Algorithm</span>
                <strong>{algorithm}</strong>
              </div>

              <div>
                <span>Time elapsed</span>
                <strong>
                  {simulationStarted
                    ? `${elapsedTime} units`
                    : '0 units'}
                </strong>
              </div>
            </div>
          </div>

        </section>
        )}
        {/* Performance Metrics */}
        
          {isMetricsPage && (
  <section className="panel metrics-panel" id="metrics">
          <div className="panel-heading">
            <div>
              <p className="panel-label">SCHEDULING ANALYSIS</p>
              <h3>Performance Metrics</h3>
            </div>

            <span className="panel-tag">
              {simulationStarted ? 'Calculated' : 'Awaiting simulation'}
            </span>
          </div>

          {!simulationStarted ? (
            <div className="table-placeholder">
              Start a CPU simulation to calculate performance metrics.
            </div>
          ) : (
            <>
              <div className="metrics-summary">
                <div className="metric-card">
                  <span>Average Turnaround Time</span>
                  <strong>{metrics.averageTAT.toFixed(2)}</strong>
                  <small>Time units</small>
                </div>

                <div className="metric-card">
                  <span>Average Waiting Time</span>
                  <strong>{metrics.averageWT.toFixed(2)}</strong>
                  <small>Time units</small>
                </div>
              </div>

              <div className="table-wrapper">
                <table className="process-table">
                  <thead>
                    <tr>
                      <th>Process ID</th>
                      <th>Completion Time (CT)</th>
                      <th>Turnaround Time (TAT)</th>
                      <th>Waiting Time (WT)</th>
                    </tr>
                  </thead>

                  <tbody>
                    {metrics.rows.map((row) => (
                      <tr key={row.id}>
                        <td><strong>{row.id}</strong></td>
                        <td>{row.completion}</td>
                        <td>{row.turnaround}</td>
                        <td>{row.waiting}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </section>
        )}
        {/* Process Management */}
      
          {isProcessPage && (
  <section className="panel process-panel" id="processes">
          <div className="panel-heading">
            <div>
              <p className="panel-label">PROCESS TABLE</p>
              <h3>Process Management</h3>
            </div>

            <span className="panel-tag">
              {processes.length} processes
            </span>
          </div>

          <form className="process-form" onSubmit={addProcess}>
            <div className="form-field">
              <label htmlFor="processId">Process ID</label>
              <input
                id="processId"
                type="text"
                placeholder="Example: P1"
                value={processId}
                onChange={(e) => setProcessId(e.target.value)}
              />
            </div>

            <div className="form-field">
              <label htmlFor="arrivalTime">Arrival Time</label>
              <input
                id="arrivalTime"
                type="number"
                min="0"
                placeholder="0"
                value={arrivalTime}
                onChange={(e) => setArrivalTime(e.target.value)}
              />
            </div>

            <div className="form-field">
              <label htmlFor="burstTime">Burst Time</label>
              <input
                id="burstTime"
                type="number"
                min="1"
                placeholder="5"
                value={burstTime}
                onChange={(e) => setBurstTime(e.target.value)}
              />
            </div>

            <div className="form-field">
              <label htmlFor="priority">Priority</label>
              <input
                id="priority"
                type="number"
                min="1"
                value={priority}
                onChange={(e) => setPriority(e.target.value)}
              />
            </div>

            <button
              className="primary-button add-button"
              type="submit"
            >
              + Add Process
            </button>
          </form>

          {error && (
            <p className="error-message">{error}</p>
          )}

          <div className="table-wrapper">
            <table className="process-table">
              <thead>
                <tr>
                  <th>Process ID</th>
                  <th>Arrival Time</th>
                  <th>Burst Time</th>
                  <th>Priority</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>

              <tbody>
                {processes.length === 0 ? (
                  <tr>
                    <td colSpan="6" className="empty-table">
                      No processes added yet. Use the form above
                      to add a process.
                    </td>
                  </tr>
                ) : (
                  processes.map((process) => (
                    <tr key={process.id}>
                      <td><strong>{process.id}</strong></td>
                      <td>{process.arrival}</td>
                      <td>{process.burst}</td>
                      <td>{process.priority}</td>
                      <td>
                        <span className="waiting-status">
                          {process.status}
                        </span>
                      </td>
                      <td>
                        <button
                          className="delete-button"
                          type="button"
                          onClick={() => deleteProcess(process.id)}
                        >
                          Delete
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </section>
        )}
        {isMemoryPage && <MemoryManagement />}
        {!isDashboard && (
  <footer className="footer">
    SIMUOS · Operating System Simulation
  </footer>
)}

              {!isDashboard && <EventHistory />}

      </main>
    </div>
  )
}

export default App
