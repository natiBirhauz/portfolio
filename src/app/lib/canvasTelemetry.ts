export interface CanvasTelemetrySnapshot {
  fps: number;
  vertexCount: number;
  polygonCount: number;
  paused: boolean;
  ecoActive: boolean;
}

type TelemetryListener = (snapshot: CanvasTelemetrySnapshot) => void;

let currentSnapshot: CanvasTelemetrySnapshot = {
  fps: 60,
  vertexCount: 0,
  polygonCount: 0,
  paused: false,
  ecoActive: false,
};

const listeners = new Set<TelemetryListener>();

export function publishCanvasTelemetry(next: CanvasTelemetrySnapshot): void {
  currentSnapshot = next;
  listeners.forEach((listener) => listener(next));
}

export function getCanvasTelemetry(): CanvasTelemetrySnapshot {
  return currentSnapshot;
}

export function subscribeCanvasTelemetry(listener: TelemetryListener): () => void {
  listeners.add(listener);
  listener(currentSnapshot);
  return () => {
    listeners.delete(listener);
  };
}
