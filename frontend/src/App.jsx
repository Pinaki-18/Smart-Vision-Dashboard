import React, { useEffect, useRef, useState } from 'react'
import { useWebcam } from './hooks/useWebcam'

const COLORS = {
  known: '#00ff41',
  unknown: '#ff3333',
  object: '#ffd700',
  bg: '#0a0a0f',
  panel: '#0d0d14',
  border: '#1a1a2e',
  text: '#c8d6e5',
}

function App() {
  const { videoRef, canvasRef, isStreaming, error, startWebcam, stopWebcam } = useWebcam()
  const overlayRef = useRef(null)
  const lastFacesRef = useRef([])
  const lastObjectsRef = useRef([])
  const frameSkip = useRef(0)
  const zoneRef = useRef({ x: 100, y: 100, width: 400, height: 300 })
  const [identifiedUsers, setIdentifiedUsers] = useState([])
  const [detectedObjects, setDetectedObjects] = useState([])
  const [zoneCount, setZoneCount] = useState(0)
  const [registerName, setRegisterName] = useState('')
  const [registerMsg, setRegisterMsg] = useState('')
  const [narration, setNarration] = useState('')

  useEffect(() => {
    if (!isStreaming) {
      lastFacesRef.current = []
      lastObjectsRef.current = []
      const overlay = overlayRef.current
      if (overlay) overlay.getContext('2d').clearRect(0, 0, overlay.width, overlay.height)
      return
    }

    const interval = setInterval(async () => {
      const video = videoRef.current
      const canvas = canvasRef.current
      const overlay = overlayRef.current
      if (!video || !canvas || !overlay || video.videoWidth === 0) return

      const vw = video.videoWidth
      const vh = video.videoHeight
      canvas.width = vw
      canvas.height = vh
      canvas.getContext('2d').drawImage(video, 0, 0)
      const base64Frame = canvas.toDataURL('image/jpeg', 0.7)

      frameSkip.current++

      try {
        const promises = [
          fetch('http://localhost:8000/frame', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ frame: base64Frame })
          })
        ]

        if (frameSkip.current % 2 === 0) {
          promises.push(
            fetch('http://localhost:8000/detect-objects', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ frame: base64Frame })
            })
          )
        }

        const responses = await Promise.all(promises)
        const faceData = await responses[0].json()
        const objectData = responses[1] ? await responses[1].json() : null

        if (faceData.faces) {
          lastFacesRef.current = faceData.faces
          faceData.faces.forEach(face => {
            if (face.name !== 'Unknown') {
              setIdentifiedUsers(prev => {
                const exists = prev.find(u => u.name === face.name)
                if (exists) return prev.map(u => u.name === face.name ? { ...u, time: new Date().toLocaleTimeString(), thumbnail: base64Frame } : u)
                return [{ name: face.name, time: new Date().toLocaleTimeString(), thumbnail: base64Frame }, ...prev].slice(0, 8)
              })
            }
          })
        }

        if (objectData?.objects) {
          lastObjectsRef.current = objectData.objects
          const uniqueLabels = [...new Set(objectData.objects.map(o => o.label))]
          setDetectedObjects(uniqueLabels)
        }

      } catch (e) {}

      overlay.width = vw
      overlay.height = vh
      const oc = overlay.getContext('2d')
      oc.clearRect(0, 0, vw, vh)

      lastFacesRef.current.forEach(face => {
        const color = face.name !== 'Unknown' ? COLORS.known : COLORS.unknown
        oc.shadowColor = color
        oc.shadowBlur = 10
        oc.strokeStyle = color
        oc.lineWidth = 2
        oc.strokeRect(face.x, face.y, face.width, face.height)
        oc.shadowBlur = 0
        oc.fillStyle = color
        oc.font = 'bold 14px monospace'
        const conf = face.confidence ? ` ${(face.confidence * 100).toFixed(0)}%` : ''
        oc.fillText(`#${face.id} ${face.name}${conf}`, face.x + 4, face.y > 20 ? face.y - 6 : face.y + face.height + 16)
      })

      lastObjectsRef.current.forEach(obj => {
        oc.shadowColor = COLORS.object
        oc.shadowBlur = 6
        oc.strokeStyle = COLORS.object
        oc.lineWidth = 1.5
        oc.strokeRect(obj.x, obj.y, obj.width, obj.height)
        oc.shadowBlur = 0
        oc.fillStyle = COLORS.object
        oc.font = '12px monospace'
        oc.fillText(`${obj.label} ${(obj.confidence * 100).toFixed(0)}%`, obj.x + 2, obj.y > 16 ? obj.y - 4 : obj.y + obj.height + 13)
      })

      const zone = zoneRef.current
      oc.strokeStyle = '#00bfff'
      oc.lineWidth = 2
      oc.setLineDash([8, 4])
      oc.strokeRect(zone.x, zone.y, zone.width, zone.height)
      oc.setLineDash([])
      oc.fillStyle = '#00bfff'
      oc.font = '12px monospace'
      oc.fillText('ZONE', zone.x + 4, zone.y + 16)

      let count = 0
      lastFacesRef.current.forEach(face => {
        const cx = face.x + face.width / 2
        const cy = face.y + face.height / 2
        if (cx > zone.x && cx < zone.x + zone.width && cy > zone.y && cy < zone.y + zone.height) count++
      })
      lastObjectsRef.current.forEach(obj => {
        const cx = obj.x + obj.width / 2
        const cy = obj.y + obj.height / 2
        if (cx > zone.x && cx < zone.x + zone.width && cy > zone.y && cy < zone.y + zone.height) count++
      })
      setZoneCount(count)

    }, 1000 / 6)

    const alertInterval = setInterval(async () => {
      try {
        const res = await fetch('http://localhost:8000/alerts')
        const data = await res.json()
        if (data.alerts && data.alerts.length > 0) {
          alert(data.alerts[0])
        }
      } catch (e) {}
    }, 5000)

    return () => {
      clearInterval(interval)
      clearInterval(alertInterval)
    }
  }, [isStreaming])

  const handleRegister = async () => {
    if (!registerName.trim()) return setRegisterMsg('Enter a name first!')
    const video = videoRef.current
    const canvas = canvasRef.current
    if (!video || !canvas || !isStreaming) return setRegisterMsg('Start camera first!')
    canvas.width = video.videoWidth
    canvas.height = video.videoHeight
    canvas.getContext('2d').drawImage(video, 0, 0)
    canvas.toBlob(async (blob) => {
      const formData = new FormData()
      formData.append('file', blob, 'face.jpg')
      try {
        const res = await fetch(`http://localhost:8000/register-face?name=${encodeURIComponent(registerName)}`, { method: 'POST', body: formData })
        const data = await res.json()
        setRegisterMsg(data.message || 'Registered!')
        setRegisterName('')
      } catch {
        setRegisterMsg('Registration failed!')
      }
    }, 'image/jpeg')
  }

  const handleNarrate = async () => {
    try {
      const res = await fetch('http://localhost:8000/narrate-scene', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          faces: lastFacesRef.current,
          objects: lastObjectsRef.current
        })
      })
      const data = await res.json()
      setNarration(data.narration)
    } catch {
      setNarration('Failed to narrate scene.')
    }
  }

  return (
    <div style={{ display: 'flex', fontFamily: 'monospace', background: COLORS.bg, color: COLORS.text, minHeight: '100vh' }}>
      <div style={{ flex: 1, padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <h1 style={{ color: COLORS.known, margin: 0, fontSize: '1.3rem', letterSpacing: '2px' }}>⬡ SMART VISION DASHBOARD</h1>
          {isStreaming && <span style={{ background: '#00ff4122', color: COLORS.known, padding: '3px 12px', borderRadius: '20px', fontSize: '11px', border: `1px solid ${COLORS.known}` }}>● LIVE</span>}
        </div>

        {error && <p style={{ color: COLORS.unknown, background: '#ff333322', padding: '8px 12px', borderRadius: '4px', margin: 0 }}>{error}</p>}

        <div style={{ position: 'relative', width: '640px', height: '480px', borderRadius: '8px', overflow: 'hidden', border: `1px solid ${COLORS.border}`, boxShadow: `0 0 20px #00ff4122` }}>
          <video ref={videoRef} style={{ width: '640px', height: '480px', background: '#050508', display: 'block' }} muted />
          <canvas ref={canvasRef} style={{ display: 'none' }} />
          <canvas ref={overlayRef} style={{ position: 'absolute', top: 0, left: 0, width: '640px', height: '480px', pointerEvents: 'none' }} />
          {!isStreaming && (
            <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#050508' }}>
              <p style={{ color: '#2a2a3e', fontSize: '0.9rem', letterSpacing: '3px' }}>[ CAMERA OFFLINE ]</p>
            </div>
          )}
        </div>

        <div style={{ display: 'flex', gap: '0.75rem' }}>
          <button onClick={startWebcam} disabled={isStreaming}
            style={{ padding: '0.5rem 1.5rem', background: isStreaming ? '#1a1a2e' : COLORS.known, color: isStreaming ? '#333' : '#000', border: 'none', cursor: isStreaming ? 'not-allowed' : 'pointer', fontWeight: 'bold', borderRadius: '4px', fontFamily: 'monospace', letterSpacing: '1px' }}>
            ▶ START
          </button>
          <button onClick={stopWebcam} disabled={!isStreaming}
            style={{ padding: '0.5rem 1.5rem', background: !isStreaming ? '#1a1a2e' : COLORS.unknown, color: !isStreaming ? '#333' : '#fff', border: 'none', cursor: !isStreaming ? 'not-allowed' : 'pointer', fontWeight: 'bold', borderRadius: '4px', fontFamily: 'monospace', letterSpacing: '1px' }}>
            ■ STOP
          </button>
        </div>

        <div style={{ background: COLORS.panel, padding: '1rem', borderRadius: '8px', border: `1px solid ${COLORS.border}`, maxWidth: '640px' }}>
          <p style={{ color: COLORS.known, margin: '0 0 0.75rem', fontSize: '0.8rem', letterSpacing: '2px' }}>◈ REGISTER FACE</p>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <input value={registerName} onChange={e => setRegisterName(e.target.value)}
              placeholder="Enter name..." onKeyDown={e => e.key === 'Enter' && handleRegister()}
              style={{ flex: 1, padding: '0.5rem 0.75rem', background: '#0a0a14', color: '#fff', border: `1px solid ${COLORS.border}`, borderRadius: '4px', fontFamily: 'monospace', outline: 'none' }} />
            <button onClick={handleRegister}
              style={{ padding: '0.5rem 1rem', background: COLORS.known, color: '#000', border: 'none', cursor: 'pointer', fontWeight: 'bold', borderRadius: '4px', fontFamily: 'monospace' }}>
              REGISTER
            </button>
          </div>
          {registerMsg && <p style={{ color: registerMsg.includes('fail') || registerMsg.includes('Error') ? COLORS.unknown : COLORS.known, margin: '0.5rem 0 0', fontSize: '12px' }}>{registerMsg}</p>}
        </div>

        {detectedObjects.length > 0 && (
          <div style={{ background: COLORS.panel, padding: '0.75rem 1rem', borderRadius: '8px', border: `1px solid ${COLORS.border}`, maxWidth: '640px' }}>
            <p style={{ color: COLORS.object, margin: '0 0 0.5rem', fontSize: '0.8rem', letterSpacing: '2px' }}>◈ DETECTED OBJECTS</p>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
              {detectedObjects.map((obj, i) => (
                <span key={i} style={{ background: '#ffd70022', color: COLORS.object, padding: '2px 10px', borderRadius: '20px', fontSize: '12px', border: `1px solid ${COLORS.object}` }}>{obj}</span>
              ))}
            </div>
          </div>
        )}

        <div style={{ background: COLORS.panel, padding: '0.75rem 1rem', borderRadius: '8px', border: `1px solid #00bfff`, maxWidth: '640px' }}>
          <p style={{ color: '#00bfff', margin: 0, fontSize: '0.8rem', letterSpacing: '2px' }}>◈ ZONE OCCUPANCY: {zoneCount} object(s)</p>
        </div>

        <div style={{ background: COLORS.panel, padding: '1rem', borderRadius: '8px', border: `1px solid #9b59b6`, maxWidth: '640px' }}>
          <p style={{ color: '#9b59b6', margin: '0 0 0.75rem', fontSize: '0.8rem', letterSpacing: '2px' }}>◈ SCENE NARRATION</p>
          <button onClick={handleNarrate} style={{ padding: '0.5rem 1rem', background: '#9b59b6', color: '#fff', border: 'none', cursor: 'pointer', fontWeight: 'bold', borderRadius: '4px', fontFamily: 'monospace' }}>
            NARRATE SCENE
          </button>
          {narration && <p style={{ color: '#c8d6e5', margin: '0.75rem 0 0', fontSize: '13px', lineHeight: '1.5' }}>{narration}</p>}
        </div>
      </div>

      <div style={{ width: '280px', background: COLORS.panel, borderLeft: `1px solid ${COLORS.border}`, padding: '1.5rem', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
        <p style={{ color: COLORS.known, margin: 0, fontSize: '0.8rem', letterSpacing: '2px', borderBottom: `1px solid ${COLORS.border}`, paddingBottom: '0.75rem' }}>◈ IDENTITY FEED</p>
        <div style={{ overflowY: 'auto', flex: 1 }}>
          {identifiedUsers.length === 0
            ? <p style={{ color: '#2a2a3e', fontSize: '12px', letterSpacing: '1px' }}>[ NO IDENTITY DETECTED ]</p>
            : identifiedUsers.map((user, i) => (
              <div key={i} style={{ background: '#0a0a14', padding: '10px', marginBottom: '10px', borderLeft: `3px solid ${COLORS.known}`, borderRadius: '4px' }}>
                <img src={user.thumbnail} alt={user.name} style={{ width: '100%', height: '80px', objectFit: 'cover', borderRadius: '4px', filter: 'brightness(0.9)' }} />
                <p style={{ margin: '6px 0 2px', color: COLORS.known, fontWeight: 'bold', fontSize: '13px', letterSpacing: '1px' }}>{user.name.toUpperCase()}</p>
                <p style={{ margin: 0, color: '#2a2a4e', fontSize: '11px' }}>{user.time}</p>
              </div>
            ))
          }
        </div>
      </div>
    </div>
  )
}

export default App