import React from 'react'
import Globe3D from './components/globe'

export default function App() {
  return (
   <>
     <main className="w-full h-screen bg-black">
      <Globe3D modelPath="/earth/scene.gltf" />
    </main>
   </>
  )
}
