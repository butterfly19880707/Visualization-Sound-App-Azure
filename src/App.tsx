/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useEffect, useRef, useState } from 'react';
import { Mic, MicOff, Play, Pause, Info, Droplets } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface Ripple {
  x: number;
  y: number;
  radius: number;
  maxRadius: number;
  opacity: number;
  color: string;
  lineWidth: number;
}

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [isListening, setIsListening] = useState(false);
  const [audioContext, setAudioContext] = useState<AudioContext | null>(null);
  const [analyser, setAnalyser] = useState<AnalyserNode | null>(null);
  const [showInfo, setShowInfo] = useState(false);
  
  const ripplesRef = useRef<Ripple[]>([]);
  const animationFrameRef = useRef<number>(null);
  const dataArrayRef = useRef<Uint8Array>(null);
  const lastBeatRef = useRef<number>(0);

  const startAudio = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const context = new (window.AudioContext || (window as any).webkitAudioContext)();
      const source = context.createMediaStreamSource(stream);
      const analyserNode = context.createAnalyser();
      
      analyserNode.fftSize = 256;
      source.connect(analyserNode);
      
      const bufferLength = analyserNode.frequencyBinCount;
      dataArrayRef.current = new Uint8Array(bufferLength);
      
      setAudioContext(context);
      setAnalyser(analyserNode);
      setIsListening(true);
    } catch (err) {
      console.error('Error accessing microphone:', err);
      alert('Microphone access is required for the visualizer to work.');
    }
  };

  const stopAudio = () => {
    if (audioContext) {
      audioContext.close();
      setAudioContext(null);
      setAnalyser(null);
      setIsListening(false);
    }
  };

  const createRipple = (x?: number, y?: number, intensity: number = 1) => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const rand = Math.random();
    let color = '#87CEEB'; // Sky Blue
    if (rand > 0.85) color = '#FFD700'; // Gold
    else if (rand > 0.7) color = '#C0C0C0'; // Silver

    const newRipple: Ripple = {
      x: x ?? Math.random() * canvas.width,
      y: y ?? Math.random() * canvas.height,
      radius: 0,
      maxRadius: (50 + Math.random() * 150) * intensity,
      opacity: 0.8,
      color,
      lineWidth: 1 + Math.random() * 3,
    };
    ripplesRef.current.push(newRipple);
  };

  const animate = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Clear with a slight trail effect
    ctx.fillStyle = 'rgba(10, 25, 47, 0.15)'; // Deep blue background
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    if (analyser && dataArrayRef.current) {
      analyser.getByteFrequencyData(dataArrayRef.current);
      
      // Calculate average volume
      let sum = 0;
      for (let i = 0; i < dataArrayRef.current.length; i++) {
        sum += dataArrayRef.current[i];
      }
      const average = sum / dataArrayRef.current.length;
      
      // Beat detection
      const now = Date.now();
      if (average > 60 && now - lastBeatRef.current > 200) {
        createRipple(undefined, undefined, average / 50);
        lastBeatRef.current = now;
      }

      // Subtle constant rain
      if (Math.random() > 0.95) {
        createRipple();
      }
    } else {
      // Idle animation
      if (Math.random() > 0.98) {
        createRipple();
      }
    }

    // Update and draw ripples
    ripplesRef.current = ripplesRef.current.filter(ripple => ripple.opacity > 0.01);
    
    ripplesRef.current.forEach(ripple => {
      ripple.radius += 2;
      ripple.opacity *= 0.98;

      // Draw 3 concentric rings for each ripple
      const ringCount = 3;
      const ringSpacing = 20;

      for (let i = 0; i < ringCount; i++) {
        const currentRadius = ripple.radius - (i * ringSpacing);
        if (currentRadius <= 0) continue;

        const currentOpacity = ripple.opacity * (1 - (i * 0.3));
        if (currentOpacity <= 0.01) continue;

        let strokeColor = `rgba(135, 206, 235, ${currentOpacity})`; // Blue
        if (ripple.color === '#FFD700') strokeColor = `rgba(255, 215, 0, ${currentOpacity})`; // Gold
        if (ripple.color === '#C0C0C0') strokeColor = `rgba(192, 192, 192, ${currentOpacity})`; // Silver

        ctx.beginPath();
        ctx.arc(ripple.x, ripple.y, currentRadius, 0, Math.PI * 2);
        ctx.strokeStyle = strokeColor;
        ctx.lineWidth = ripple.lineWidth * (1 - (i * 0.25));
        ctx.stroke();
      }
    });

    animationFrameRef.current = requestAnimationFrame(animate);
  };

  useEffect(() => {
    const handleResize = () => {
      if (canvasRef.current) {
        canvasRef.current.width = window.innerWidth;
        canvasRef.current.height = window.innerHeight;
      }
    };

    window.addEventListener('resize', handleResize);
    handleResize();
    animate();

    return () => {
      window.removeEventListener('resize', handleResize);
      if (animationFrameRef.current) cancelAnimationFrame(animationFrameRef.current);
    };
  }, [analyser]);

  const handleCanvasClick = (e: React.MouseEvent) => {
    createRipple(e.clientX, e.clientY, 1.5);
  };

  return (
    <div className="relative w-full h-screen overflow-hidden bg-[#0a192f] font-sans text-white">
      {/* Background Canvas */}
      <canvas
        ref={canvasRef}
        className="absolute inset-0 cursor-crosshair"
        onClick={handleCanvasClick}
      />

      {/* Overlay UI */}
      <div className="absolute inset-0 pointer-events-none flex flex-col justify-between p-8">
        {/* Header */}
        <motion.header 
          initial={{ y: -20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          className="flex justify-between items-start"
        >
          <div>
            <h1 className="text-4xl font-light tracking-widest text-[#87CEEB] uppercase">
              Azure <span className="text-[#C0C0C0]">Silver</span> <span className="text-[#FFD700]">Ripples</span>
            </h1>
            <p className="text-xs tracking-[0.3em] text-[#87CEEB]/60 mt-2 uppercase">
              Audio Reactive Pond Atmosphere
            </p>
          </div>
          <button 
            onClick={() => setShowInfo(!showInfo)}
            className="pointer-events-auto p-2 rounded-full border border-[#87CEEB]/20 hover:bg-[#87CEEB]/10 transition-colors"
          >
            <Info size={20} className="text-[#87CEEB]" />
          </button>
        </motion.header>

        {/* Center Prompt */}
        {!isListening && (
          <motion.div 
            initial={{ scale: 0.9, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            className="flex flex-col items-center justify-center gap-6"
          >
            <div className="w-24 h-24 rounded-full border-2 border-[#FFD700]/30 flex items-center justify-center animate-pulse">
              <Droplets size={40} className="text-[#FFD700]" />
            </div>
            <p className="text-[#87CEEB] tracking-widest text-sm uppercase">
              Click the microphone to begin the rain
            </p>
          </motion.div>
        )}

        {/* Footer Controls */}
        <motion.footer 
          initial={{ y: 20, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          className="flex justify-center items-center gap-8"
        >
          <button
            onClick={isListening ? stopAudio : startAudio}
            className="pointer-events-auto group relative flex items-center justify-center w-16 h-16 rounded-full bg-transparent border border-[#FFD700]/40 hover:border-[#FFD700] transition-all duration-500"
          >
            <div className="absolute inset-0 rounded-full bg-[#FFD700]/5 group-hover:bg-[#FFD700]/10 transition-all" />
            {isListening ? (
              <MicOff size={24} className="text-[#FFD700]" />
            ) : (
              <Mic size={24} className="text-[#FFD700]" />
            )}
          </button>
        </motion.footer>
      </div>

      {/* Info Modal */}
      <AnimatePresence>
        {showInfo && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="absolute inset-0 z-50 flex items-center justify-center bg-[#0a192f]/90 backdrop-blur-sm p-4"
          >
            <motion.div 
              initial={{ y: 20, scale: 0.95 }}
              animate={{ y: 0, scale: 1 }}
              className="max-w-md w-full bg-[#112240] border border-[#87CEEB]/20 p-8 rounded-2xl shadow-2xl"
            >
              <h2 className="text-2xl font-light text-[#FFD700] mb-4 tracking-wide">The Azure Pond</h2>
              <div className="space-y-4 text-[#87CEEB]/80 leading-relaxed font-light">
                <p>
                  Experience a serene digital pond where every sound creates a ripple. 
                  The blue ripples represent the calm water, the silver ones evoke 
                  moonlight reflections, and the gold ones signify the sunlight 
                  breaking through the rain.
                </p>
                <ul className="list-disc list-inside space-y-2 text-sm">
                  <li>Enable microphone to see sound-reactive ripples</li>
                  <li>Click anywhere on the pond to create your own drops</li>
                  <li>Higher frequencies create smaller, faster ripples</li>
                  <li>Loud beats trigger golden sun-kissed waves</li>
                </ul>
              </div>
              <button 
                onClick={() => setShowInfo(false)}
                className="mt-8 w-full py-3 rounded-lg border border-[#FFD700]/40 text-[#FFD700] hover:bg-[#FFD700]/10 transition-all uppercase tracking-widest text-xs"
              >
                Return to Pond
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <style>{`
        @keyframes pulse-slow {
          0%, 100% { opacity: 0.3; transform: scale(1); }
          50% { opacity: 0.6; transform: scale(1.05); }
        }
      `}</style>
    </div>
  );
}
