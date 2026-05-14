import React, { useEffect, useRef, useState } from 'react';
import { BrowserMultiFormatReader, NotFoundException } from '@zxing/library';
import { Camera, AlertCircle } from 'lucide-react';

export default function BarcodeScanner({ onDetected, onCancel }) {
  const videoRef = useRef(null);
  const [error, setError] = useState(null);
  const [hasPermission, setHasPermission] = useState(false);
  const [isScanning, setIsScanning] = useState(false);

  useEffect(() => {
    let codeReader;

    const startScanner = async () => {
      try {
        // Request camera permissions first
        await navigator.mediaDevices.getUserMedia({ video: true });
        setHasPermission(true);

        codeReader = new BrowserMultiFormatReader();
        setIsScanning(true);

        codeReader.decodeFromVideoDevice(undefined, videoRef.current, (result, err) => {
          if (result) {
            // Found a barcode
            onDetected(result.getText());
          }
          if (err && !(err instanceof NotFoundException)) {
            console.error(err);
          }
        });
      } catch (err) {
        if (err.name === 'NotAllowedError') {
          setError('Camera access denied. Please enable camera permissions to scan barcodes.');
        } else {
          setError('Failed to access camera: ' + err.message);
        }
        setIsScanning(false);
      }
    };

    startScanner();

    // Cleanup: IMPORTANT to stop the webcam when unmounting
    return () => {
      if (codeReader) {
        codeReader.stopContinuousDecode();
      }
    };
  }, [onDetected]);

  return (
    <div className="flex flex-col items-center justify-center p-4">
      {error ? (
        <div className="flex flex-col items-center p-6 text-center bg-destructive/10 text-destructive rounded-xl">
          <AlertCircle size={48} className="mb-4" />
          <p className="font-medium">{error}</p>
          <button 
            onClick={onCancel}
            className="mt-4 px-4 py-2 bg-destructive text-white rounded-md hover:bg-destructive/90 transition-colors"
          >
            Enter Manually
          </button>
        </div>
      ) : (
        <div className="w-full max-w-sm overflow-hidden rounded-xl bg-black relative aspect-video flex items-center justify-center">
          {!hasPermission ? (
            <div className="flex flex-col items-center text-white">
              <Camera size={32} className="mb-2 animate-pulse" />
              <p>Requesting camera access...</p>
            </div>
          ) : (
            <>
              <video 
                ref={videoRef} 
                className="w-full h-full object-cover" 
                muted 
                playsInline 
              />
              {/* Scanner targeting box overlay */}
              <div className="absolute inset-0 pointer-events-none border-[40px] border-black/50">
                <div className="w-full h-full border-2 border-primary border-dashed relative">
                  <div className="absolute top-1/2 left-0 w-full h-0.5 bg-primary/50 animate-pulse"></div>
                </div>
              </div>
            </>
          )}
        </div>
      )}
      
      {!error && (
        <p className="mt-4 text-sm text-muted-foreground text-center">
          Position the barcode inside the frame to scan.
        </p>
      )}
    </div>
  );
}
