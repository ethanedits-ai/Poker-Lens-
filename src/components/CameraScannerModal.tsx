import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Card, DetectedCard, ScanApiResponse } from '../types/poker';
import { CardView } from './CardView';
import {
  Camera,
  RotateCw,
  Zap,
  ZapOff,
  X,
  Upload,
  Check,
  AlertCircle,
  Loader2,
  Scan,
  RefreshCcw,
} from 'lucide-react';
import { sounds } from '../utils/soundEffects';

interface CameraScannerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onApplyDetectedCards: (
    cards: Card[],
    targetRole: 'hole' | 'board' | 'auto'
  ) => void;
  fourColorDeck?: boolean;
}

export const CameraScannerModal: React.FC<CameraScannerModalProps> = ({
  isOpen,
  onClose,
  onApplyDetectedCards,
  fourColorDeck = true,
}) => {
  const [scanMode, setScanMode] = useState<'hole' | 'board' | 'all'>('hole');
  const [isStreaming, setIsStreaming] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [hasTorch, setHasTorch] = useState(false);
  const [torchOn, setTorchOn] = useState(false);
  const [isScanning, setIsScanning] = useState(false);
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [detectedCards, setDetectedCards] = useState<DetectedCard[]>([]);
  const [scanSummary, setScanSummary] = useState<string | null>(null);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // Stop camera helper
  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setIsStreaming(false);
    setTorchOn(false);
    setHasTorch(false);
  }, []);

  // Start camera helper
  const startCamera = useCallback(async () => {
    stopCamera();
    setCameraError(null);

    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error('Camera access is not supported by your browser.');
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: facingMode },
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
        audio: false,
      });

      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
        setIsStreaming(true);
      }

      // Check for torch capability
      const track = stream.getVideoTracks()[0];
      const capabilities = (track.getCapabilities ? track.getCapabilities() : {}) as any;
      if (capabilities && 'torch' in capabilities) {
        setHasTorch(true);
      }
    } catch (err: any) {
      console.warn('Camera initialization error:', err);
      setCameraError(
        err.name === 'NotAllowedError'
          ? 'Camera permission was denied. You can still upload a photo or pick cards manually.'
          : 'Could not connect to camera. Please check permissions or upload a photo.'
      );
      setIsStreaming(false);
    }
  }, [facingMode, stopCamera]);

  useEffect(() => {
    if (isOpen) {
      setCapturedImage(null);
      setDetectedCards([]);
      setScanSummary(null);
      startCamera();
    } else {
      stopCamera();
    }
    return () => {
      stopCamera();
    };
  }, [isOpen, startCamera, stopCamera]);

  const toggleTorch = async () => {
    if (!streamRef.current) return;
    const track = streamRef.current.getVideoTracks()[0];
    if (track && hasTorch) {
      try {
        const nextState = !torchOn;
        await (track as any).applyConstraints({
          advanced: [{ torch: nextState }],
        });
        setTorchOn(nextState);
      } catch (e) {
        console.error('Failed to toggle torch', e);
      }
    }
  };

  const switchCamera = () => {
    setFacingMode((prev) => (prev === 'environment' ? 'user' : 'environment'));
  };

  // Capture current frame from video
  const captureFrame = (): string | null => {
    if (!videoRef.current) return null;
    const video = videoRef.current;
    if (video.videoWidth === 0 || video.videoHeight === 0) return null;

    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL('image/jpeg', 0.88);
  };

  // Send photo to Gemini Vision endpoint
  const analyzeImage = async (dataUrl: string) => {
    setIsScanning(true);
    setCapturedImage(dataUrl);
    setCameraError(null);

    try {
      const response = await fetch('/api/scan-cards', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: dataUrl,
          mode: scanMode,
        }),
      });

      if (!response.ok) {
        const errJson = await response.json().catch(() => ({}));
        throw new Error(errJson.error || `Server responded with ${response.status}`);
      }

      const data: ScanApiResponse = await response.json();
      setDetectedCards(data.detectedCards || []);
      setScanSummary(data.summary || null);

      if (data.detectedCards && data.detectedCards.length > 0) {
        sounds.playScanSuccess();
      }
    } catch (err: any) {
      console.error('Scan error:', err);
      setCameraError(err.message || 'Failed to detect cards. Please try again.');
    } finally {
      setIsScanning(false);
    }
  };

  const handleSnapAndScan = () => {
    sounds.playChipClick();
    const snap = captureFrame();
    if (snap) {
      analyzeImage(snap);
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const result = event.target?.result as string;
      if (result) {
        analyzeImage(result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleApply = () => {
    if (detectedCards.length === 0) return;
    const cardsToApply: Card[] = detectedCards.map((dc) => ({
      rank: dc.rank,
      suit: dc.suit,
    }));

    sounds.playWinChime();
    const roleMapping = scanMode === 'all' ? 'auto' : scanMode;
    onApplyDetectedCards(cardsToApply, roleMapping);
    onClose();
  };

  const handleRetake = () => {
    setCapturedImage(null);
    setDetectedCards([]);
    setScanSummary(null);
    setCameraError(null);
    if (!isStreaming) {
      startCamera();
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/90 backdrop-blur-md animate-in fade-in duration-150">
      <div className="relative w-full max-w-xl bg-zinc-950 border border-zinc-800 rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[95vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-zinc-800/80 bg-zinc-900/60 z-10">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center">
              <Camera className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white flex items-center gap-1.5">
                AI Card Lens
              </h2>
              <p className="text-[11px] text-zinc-400">
                Point camera at cards to scan and read instantly
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 text-zinc-400 hover:text-white rounded-xl hover:bg-zinc-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scan Mode Toggle */}
        <div className="p-3 bg-zinc-900/40 border-b border-zinc-800/50 flex gap-1.5 justify-center">
          <button
            type="button"
            onClick={() => setScanMode('hole')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
              scanMode === 'hole'
                ? 'bg-emerald-500 text-zinc-950 shadow-md font-bold'
                : 'text-zinc-400 hover:text-zinc-200 bg-zinc-800/50'
            }`}
          >
            My Hand (2 Cards)
          </button>
          <button
            type="button"
            onClick={() => setScanMode('board')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
              scanMode === 'board'
                ? 'bg-emerald-500 text-zinc-950 shadow-md font-bold'
                : 'text-zinc-400 hover:text-zinc-200 bg-zinc-800/50'
            }`}
          >
            Board (Community)
          </button>
          <button
            type="button"
            onClick={() => setScanMode('all')}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
              scanMode === 'all'
                ? 'bg-emerald-500 text-zinc-950 shadow-md font-bold'
                : 'text-zinc-400 hover:text-zinc-200 bg-zinc-800/50'
            }`}
          >
            Full Table / Auto
          </button>
        </div>

        {/* Viewfinder / Preview Section */}
        <div className="relative flex-1 bg-black min-h-[300px] max-h-[460px] overflow-hidden flex items-center justify-center">
          {/* Live Video Stream */}
          {!capturedImage && (
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className="w-full h-full object-cover"
            />
          )}

          {/* Captured Image Display with Overlay */}
          {capturedImage && (
            <div className="relative w-full h-full flex items-center justify-center">
              <img
                src={capturedImage}
                alt="Captured cards"
                className="w-full h-full object-contain max-h-[440px]"
              />

              {/* Bounding boxes overlay if Gemini returned box_2d */}
              {detectedCards.map((dc, i) => {
                if (!dc.box_2d || dc.box_2d.length !== 4) return null;
                const [ymin, xmin, ymax, xmax] = dc.box_2d;
                return (
                  <div
                    key={i}
                    style={{
                      top: `${ymin / 10}%`,
                      left: `${xmin / 10}%`,
                      height: `${(ymax - ymin) / 10}%`,
                      width: `${(xmax - xmin) / 10}%`,
                    }}
                    className="absolute border-2 border-emerald-400 bg-emerald-500/20 rounded shadow-lg pointer-events-none animate-in fade-in"
                  >
                    <span className="absolute -top-6 left-0 px-1.5 py-0.5 text-[10px] font-mono font-bold bg-emerald-500 text-zinc-950 rounded shadow">
                      {dc.rank}
                      {dc.suit} ({Math.round((dc.confidence || 0.9) * 100)}%)
                    </span>
                  </div>
                );
              })}
            </div>
          )}

          {/* Scanning Reticle Overlay (when streaming) */}
          {!capturedImage && isStreaming && (
            <div className="absolute inset-0 pointer-events-none flex flex-col items-center justify-between p-6">
              {/* Corner brackets */}
              <div className="w-full h-full relative border-2 border-dashed border-emerald-400/40 rounded-2xl flex items-center justify-center">
                {/* Horizontal laser scan beam */}
                <div className="absolute inset-x-0 h-0.5 bg-gradient-to-r from-transparent via-emerald-400 to-transparent animate-pulse shadow-[0_0_12px_#10b981]" />
                <span className="bg-black/60 px-3 py-1 rounded-full text-xs font-mono text-emerald-300 border border-emerald-500/30 backdrop-blur-sm">
                  {scanMode === 'hole'
                    ? 'Align 2 player cards'
                    : scanMode === 'board'
                    ? 'Align community cards'
                    : 'Align playing cards'}
                </span>
              </div>
            </div>
          )}

          {/* Scanning / Loading Spinner */}
          {isScanning && (
            <div className="absolute inset-0 z-30 bg-black/75 backdrop-blur-sm flex flex-col items-center justify-center p-6 text-center">
              <Loader2 className="w-10 h-10 text-emerald-400 animate-spin mb-3" />
              <h4 className="text-base font-bold text-white mb-1">
                Gemini Vision AI Analyzing Cards...
              </h4>
              <p className="text-xs text-zinc-400 max-w-xs">
                Extracting ranks, suits, and spatial orientation from photo
              </p>
            </div>
          )}

          {/* Camera Error Message */}
          {cameraError && !isScanning && (
            <div className="absolute inset-0 z-20 bg-zinc-950/90 flex flex-col items-center justify-center p-6 text-center">
              <AlertCircle className="w-10 h-10 text-amber-400 mb-2" />
              <p className="text-sm font-medium text-zinc-200 mb-4 max-w-sm">
                {cameraError}
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={startCamera}
                  className="px-4 py-2 text-xs font-semibold bg-emerald-500 text-zinc-950 rounded-xl hover:bg-emerald-400 cursor-pointer flex items-center gap-1.5"
                >
                  <RefreshCcw className="w-3.5 h-3.5" />
                  Retry Camera
                </button>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="px-4 py-2 text-xs font-semibold bg-zinc-800 text-white rounded-xl hover:bg-zinc-700 cursor-pointer flex items-center gap-1.5"
                >
                  <Upload className="w-3.5 h-3.5" />
                  Upload Photo
                </button>
              </div>
            </div>
          )}

          {/* Viewfinder Camera Controls (Torch / Flip) */}
          {!capturedImage && isStreaming && (
            <div className="absolute top-4 right-4 flex flex-col gap-2 z-20">
              {hasTorch && (
                <button
                  type="button"
                  onClick={toggleTorch}
                  className={`p-2.5 rounded-full backdrop-blur-md transition-colors cursor-pointer ${
                    torchOn
                      ? 'bg-amber-400 text-zinc-950 shadow-lg shadow-amber-400/40'
                      : 'bg-black/50 text-white hover:bg-black/80'
                  }`}
                  title="Toggle Flashlight"
                >
                  {torchOn ? <Zap className="w-5 h-5 fill-current" /> : <ZapOff className="w-5 h-5" />}
                </button>
              )}
              <button
                type="button"
                onClick={switchCamera}
                className="p-2.5 rounded-full bg-black/50 text-white hover:bg-black/80 backdrop-blur-md transition-colors cursor-pointer"
                title="Switch Camera"
              >
                <RotateCw className="w-5 h-5" />
              </button>
            </div>
          )}
        </div>

        {/* Results Strip (when cards are detected) */}
        {capturedImage && (
          <div className="p-4 bg-zinc-900/90 border-t border-zinc-800/80">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold text-white flex items-center gap-1.5">
                <Scan className="w-3.5 h-3.5 text-emerald-400" />
                Detected {detectedCards.length}{' '}
                {detectedCards.length === 1 ? 'Card' : 'Cards'}:
              </span>
              {scanSummary && (
                <span className="text-[11px] text-zinc-400 max-w-[200px] truncate">
                  {scanSummary}
                </span>
              )}
            </div>

            {detectedCards.length > 0 ? (
              <div className="flex items-center gap-3 overflow-x-auto py-2 px-1">
                {detectedCards.map((dc, idx) => (
                  <div key={idx} className="flex flex-col items-center gap-1">
                    <CardView
                      card={{ rank: dc.rank, suit: dc.suit }}
                      size="sm"
                      fourColorDeck={fourColorDeck}
                    />
                    <span className="text-[10px] font-mono text-emerald-400 font-semibold">
                      {Math.round((dc.confidence || 0.95) * 100)}%
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="p-3 text-center text-xs text-amber-400 bg-amber-950/20 border border-amber-900/40 rounded-xl">
                No cards clearly identified. Try holding cards flat under good lighting.
              </div>
            )}
          </div>
        )}

        {/* Bottom Actions */}
        <div className="p-4 border-t border-zinc-800 bg-zinc-900/90 flex items-center justify-between gap-3">
          <input
            type="file"
            ref={fileInputRef}
            onChange={handleFileUpload}
            accept="image/*"
            className="hidden"
          />

          {!capturedImage ? (
            <>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-zinc-300 hover:text-white bg-zinc-800 hover:bg-zinc-700 rounded-xl transition-colors cursor-pointer"
              >
                <Upload className="w-4 h-4" />
                Upload / File
              </button>

              <button
                type="button"
                disabled={!isStreaming || isScanning}
                onClick={handleSnapAndScan}
                className="flex-1 flex items-center justify-center gap-2 px-5 py-3 text-sm font-bold text-zinc-950 bg-gradient-to-r from-emerald-400 to-teal-400 hover:from-emerald-300 hover:to-teal-300 rounded-2xl shadow-lg shadow-emerald-500/25 active:scale-98 transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Camera className="w-4 h-4" />
                Capture & Identify
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={handleRetake}
                className="flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-zinc-300 hover:text-white bg-zinc-800 hover:bg-zinc-700 rounded-xl transition-colors cursor-pointer"
              >
                <RefreshCcw className="w-4 h-4" />
                Retake
              </button>

              <button
                type="button"
                disabled={detectedCards.length === 0}
                onClick={handleApply}
                className="flex-1 flex items-center justify-center gap-2 px-5 py-3 text-sm font-bold text-zinc-950 bg-emerald-400 hover:bg-emerald-300 rounded-2xl shadow-lg shadow-emerald-500/30 active:scale-98 transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <Check className="w-4 h-4 stroke-[3]" />
                Apply to Poker Table ({detectedCards.length})
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
