'use client'

import { useCallback, useEffect, useState } from 'react'

interface PaneResizerProps {
  onResize: (deltaX: number) => void
}

export function PaneResizer({ onResize }: PaneResizerProps) {
  const [isDragging, setIsDragging] = useState(false)

  const handleMouseDown = useCallback((e: React.MouseEvent) => {
    e.preventDefault()
    setIsDragging(true)
  }, [])

  useEffect(() => {
    if (!isDragging) return

    let lastX = 0

    const handleMouseMove = (e: MouseEvent) => {
      if (lastX !== 0) {
        onResize(e.clientX - lastX)
      }
      lastX = e.clientX
    }

    const handleMouseUp = () => {
      setIsDragging(false)
    }

    document.addEventListener('mousemove', handleMouseMove)
    document.addEventListener('mouseup', handleMouseUp)

    return () => {
      document.removeEventListener('mousemove', handleMouseMove)
      document.removeEventListener('mouseup', handleMouseUp)
    }
  }, [isDragging, onResize])

  return (
    <div
      className="pane-resizer"
      onMouseDown={handleMouseDown}
      style={{ cursor: isDragging ? 'col-resize' : undefined }}
    />
  )
}
