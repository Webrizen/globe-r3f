import { useState, Suspense, useRef, useEffect } from 'react';
import { Canvas, useThree, useFrame } from '@react-three/fiber';
import { OrbitControls, useGLTF, Html } from '@react-three/drei';
import * as THREE from 'three';

// Loading component
function Loader() {
  return (
    <Html center>
      <div className="flex flex-col items-center justify-center bg-black bg-opacity-50 p-6 rounded-lg">
        <div className="w-16 h-16 border-4 border-blue-200 border-t-blue-500 rounded-full animate-spin mb-4"></div>
        <p className="text-white text-lg font-semibold">Loading globe...</p>
      </div>
    </Html>
  );
}

// Pin component for locations
function Pin({ position, name, onClick, isSelected }) {
  const pinRef = useRef();
  
  useFrame(() => {
    if (pinRef.current) {
      // Make pins pulse slightly
      pinRef.current.scale.setScalar(1 + Math.sin(Date.now() * 0.003) * 0.1);
    }
  });

  return (
    <mesh 
      ref={pinRef} 
      position={position} 
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
    >
      <coneGeometry args={[4, 12, 8]} />
      <meshStandardMaterial color={isSelected ? "#ff6b6b" : "#4ecdc4"} />
      <Html distanceFactor={15} position={[0, 15, 0]}>
        <div className={`px-2 py-1 rounded-full text-xs font-semibold transition-all ${isSelected ? 'bg-red-500 text-white' : 'bg-teal-500 text-white'}`}>
          {name}
        </div>
      </Html>
    </mesh>
  );
}

// Camera controller for smooth transitions
function CameraController({ targetPosition, isAnimating, onAnimationComplete }) {
  const { camera } = useThree();
  const controlsRef = useRef();
  
  useFrame(() => {
    if (!targetPosition || !isAnimating || !controlsRef.current) return;

    const controls = controlsRef.current;
    const target = new THREE.Vector3(...targetPosition);
    
    // Calculate direction to target
    const direction = new THREE.Vector3().subVectors(target, camera.position).normalize();
    
    // Move camera toward target
    camera.position.add(direction.multiplyScalar(2));
    
    // Update controls target
    controls.target.lerp(target, 0.05);
    controls.update();
    
    // Check if we're close enough to complete the animation
    if (camera.position.distanceTo(target) < 15) {
      onAnimationComplete();
    }
  });

  return <OrbitControls ref={controlsRef} enableZoom={true} enablePan={true} enableDamping={true} dampingFactor={0.05} />;
}

// 3D Model component
function Model({ modelPath }) {
  const { scene } = useGLTF(modelPath);
  return <primitive object={scene} scale={0.5} position={[0, 0, 0]} />;
}

// Main Globe3D component
export default function Globe3D({ modelPath }) {
  const [loading, setLoading] = useState(true);
  const [selectedLocation, setSelectedLocation] = useState(null);
  const [isAnimating, setIsAnimating] = useState(false);
  const [showLocations, setShowLocations] = useState(true);

  // Sample locations with lat/long coordinates
  const locations = [
    { name: "New York", lat: 40.7128, long: -74.0060 },
    { name: "London", lat: 51.5074, long: -0.1278 },
    { name: "Tokyo", lat: 35.6762, long: 139.6503 },
    { name: "Sydney", lat: -33.8688, long: 151.2093 },
    { name: "Cairo", lat: 30.0444, long: 31.2357 },
    { name: "Rio", lat: -22.9068, long: -43.1729 },
  ];

  // Convert lat/long to 3D position on sphere (radius 50 to match camera distance)
  const latLongToVector3 = (lat, long, radius = 50) => {
    const phi = (90 - lat) * (Math.PI / 180);
    const theta = (long + 180) * (Math.PI / 180);
    
    return [
      -radius * Math.sin(phi) * Math.cos(theta),
      radius * Math.cos(phi),
      radius * Math.sin(phi) * Math.sin(theta)
    ];
  };

  const handleLocationClick = (location) => {
    setSelectedLocation(location);
    setIsAnimating(true);
  };

  const resetView = () => {
    setSelectedLocation(null);
    setIsAnimating(false);
  };

  const handleAnimationComplete = () => {
    setIsAnimating(false);
  };

  return (
    <div className="w-full h-screen relative bg-gradient-to-b from-blue-50 to-indigo-100">
      {loading && (
        <div className="absolute inset-0 flex items-center justify-center bg-white bg-opacity-90 z-10">
          <div className="flex flex-col items-center">
            <div className="w-16 h-16 border-4 border-blue-200 border-t-blue-500 rounded-full animate-spin mb-4"></div>
            <p className="text-gray-700 font-semibold">Loading 3D model...</p>
          </div>
        </div>
      )}
      
      {/* Control panel */}
      <div className="absolute top-4 left-4 z-10 bg-white p-4 rounded-lg shadow-lg max-w-xs">
        <h2 className="text-lg font-bold mb-2">World Locations</h2>
        <p className="text-sm text-gray-600 mb-3">Click on a location to zoom in</p>
        
        <div className="flex items-center mb-3">
          <input 
            type="checkbox" 
            id="showPins" 
            checked={showLocations} 
            onChange={() => setShowLocations(!showLocations)}
            className="mr-2"
          />
          <label htmlFor="showPins" className="text-sm">Show location pins</label>
        </div>
        
        <div className="grid grid-cols-2 gap-2">
          {locations.map((location, index) => (
            <button
              key={index}
              onClick={() => handleLocationClick(location)}
              className={`px-2 py-1 rounded text-xs font-medium transition-colors ${
                selectedLocation?.name === location.name 
                  ? 'bg-red-500 text-white' 
                  : 'bg-indigo-100 text-indigo-800 hover:bg-indigo-200'
              }`}
            >
              {location.name}
            </button>
          ))}
        </div>
        
        {selectedLocation && (
          <button 
            onClick={resetView}
            className="w-full mt-3 px-3 py-2 bg-gray-200 text-gray-800 rounded text-sm font-medium hover:bg-gray-300 transition-colors"
          >
            Reset View
          </button>
        )}
      </div>
      
      <Canvas
        camera={{ 
          position: [0, 0, 100],
          fov: 50, 
          near: 0.1,
          far: 1000
        }}
        onCreated={() => setLoading(false)}
      >
        <Suspense fallback={<Loader />}>
          <ambientLight intensity={0.6} />
          <directionalLight position={[10, 10, 5]} intensity={1} />
          
          <Model modelPath={modelPath} />
          
          {/* Add location pins */}
          {showLocations && locations.map((location, index) => {
            const position = latLongToVector3(location.lat, location.long);
            return (
              <Pin
                key={index}
                position={position}
                name={location.name}
                onClick={() => handleLocationClick(location)}
                isSelected={selectedLocation?.name === location.name}
              />
            );
          })}
          
          <CameraController 
            targetPosition={selectedLocation ? latLongToVector3(selectedLocation.lat, selectedLocation.long, 15) : null}
            isAnimating={isAnimating}
            onAnimationComplete={handleAnimationComplete}
          />
        </Suspense>
      </Canvas>
    </div>
  );
}