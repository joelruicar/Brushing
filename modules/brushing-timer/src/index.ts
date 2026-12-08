import { requireNativeModule } from "expo";
import { Platform } from "react-native";

export type BackgroundTimerState = {
  secondsLeft: number;
  isRunning: boolean;
  isAutoPaused: boolean;
  autoPauseRemainingMs: number;
};

type NativeBrushingTimer = {
  start: (secondsLeft: number) => Promise<void>;
  stop: (secondsLeft: number) => Promise<void>;
  getState: () => Promise<BackgroundTimerState | null>;
};

const nativeModule =
  Platform.OS === "android"
    ? requireNativeModule<NativeBrushingTimer>("BrushingTimer")
    : null;

let pendingOperation = Promise.resolve();

function enqueue(operation: () => Promise<void>) {
  const result = pendingOperation.then(operation);
  pendingOperation = result.catch(() => {});
  return result;
}

export function start(secondsLeft: number) {
  return enqueue(() => nativeModule?.start(secondsLeft) ?? Promise.resolve());
}

export function stop(secondsLeft: number) {
  return enqueue(() => nativeModule?.stop(secondsLeft) ?? Promise.resolve());
}

export async function getState() {
  return (await nativeModule?.getState()) ?? null;
}
