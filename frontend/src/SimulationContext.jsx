
import { createContext, useContext, useState } from 'react'

const SimulationContext = createContext(null)

export function SimulationProvider({ children }) {
  const [processes, setProcesses] = useState([])
  const [algorithm, setAlgorithm] = useState('FCFS')
  const [timeQuantum, setTimeQuantum] = useState(2)
  const [schedule, setSchedule] = useState([])
  const [simulationStarted, setSimulationStarted] = useState(false)
  const [currentTime, setCurrentTime] = useState(0)
  const [isPlaying, setIsPlaying] = useState(false)

  const value = {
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
  }

  return (
    <SimulationContext.Provider value={value}>
      {children}
    </SimulationContext.Provider>
  )
}

export function useSimulation() {
  const context = useContext(SimulationContext)

  if (!context) {
    throw new Error('useSimulation must be used inside SimulationProvider')
  }

  return context
}
