import { useCallback, useEffect, useRef, useState } from "react";
import * as mpHands from "@mediapipe/hands";
import * as mpCamera from "@mediapipe/camera_utils";

const WRIST = 0;

export function useHandTracking() {
  const videoRef = useRef(null);
  const handsRef = useRef(null);
  const cameraRef = useRef(null);

  const [isReady, setIsReady] = useState(false);
  const [error, setError] = useState(null);
  const [handState, setHandState] = useState({
    detected: false,
    dx: 0,
    dy: 0,
  });

  const prevPosRef = useRef(null);
  const smoothDXRef = useRef(0);
  const smoothDYRef = useRef(0);

  const onResults = useCallback((results) => {
    if (!results.multiHandLandmarks?.length) {
      prevPosRef.current = null;
      smoothDXRef.current = 0;
      smoothDYRef.current = 0;

      setHandState({
        detected: false,
        dx: 0,
        dy: 0,
      });

      return;
    }

    const lm = results.multiHandLandmarks[0];
    const wrist = lm[WRIST];

    const x = 1 - wrist.x;
    const y = wrist.y;

    let dx = 0;
    let dy = 0;

    if (prevPosRef.current) {
      const rawDX = x - prevPosRef.current.x;
      const rawDY = y - prevPosRef.current.y;

      const smoothing = 0.7;

      smoothDXRef.current =
        smoothDXRef.current * smoothing + rawDX * (1 - smoothing);

      smoothDYRef.current =
        smoothDYRef.current * smoothing + rawDY * (1 - smoothing);

      dx = smoothDXRef.current;
      dy = smoothDYRef.current;
    }

    prevPosRef.current = { x, y };

    setHandState({
      detected: true,
      dx,
      dy,
    });
  }, []);

  useEffect(() => {
    let cancelled = false;
    let localStream = null;

    async function init() {
      try {
        if (!navigator.mediaDevices?.getUserMedia) {
          throw new Error("Camera API not available");
        }

       const HandsClass = mpHands.Hands || window.Hands;
const hands = new HandsClass({
          locateFile: (file) =>
            `https://cdn.jsdelivr.net/npm/@mediapipe/hands/${file}`,
        });

        hands.setOptions({
          maxNumHands: 1,
          modelComplexity: 0,
          minDetectionConfidence: 0.72,
          minTrackingConfidence: 0.55,
        });

        hands.onResults(onResults);
        handsRef.current = hands;

        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            width: 640,
            height: 480,
            facingMode: "user",
          },
        });

        localStream = stream;

        if (cancelled) {
          stream.getTracks().forEach((track) => track.stop());
          return;
        }

        if (!videoRef.current) {
          throw new Error("Video element not available");
        }

        videoRef.current.srcObject = stream;
        await videoRef.current.play();

        const camera = new mpCamera.Camera(videoRef.current, {
          onFrame: async () => {
            if (handsRef.current && videoRef.current) {
              await handsRef.current.send({
                image: videoRef.current,
              });
            }
          },
          width: 640,
          height: 480,
        });

        cameraRef.current = camera;
        await camera.start();

        if (!cancelled) {
          setIsReady(true);
        }
      } catch (err) {
        if (!cancelled) {
          console.warn("Hand tracking unavailable:", err);
          setError(err.message || "Hand tracking unavailable");
        }
      }
    }

    init();

    return () => {
      cancelled = true;

      try {
        cameraRef.current?.stop();
      } catch {}

      try {
        handsRef.current?.close();
      } catch {}

      try {
        localStream?.getTracks().forEach((track) => track.stop());
      } catch {}
    };
  }, [onResults]);

  return {
    handState,
    videoRef,
    isReady,
    error,
  };
}
