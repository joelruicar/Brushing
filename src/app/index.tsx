import * as Haptics from "expo-haptics";
import { useEffect, useRef, useState } from "react";
import {
  Alert,
  AppState,
  PermissionsAndroid,
  Platform,
  Pressable,
  StyleSheet,
  Vibration,
  View,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import AppText from "../components/AppText";
import * as BackgroundTimer from "../../modules/brushing-timer/src";

const STARTING_SECONDS = 123;

const LIGHT_THEME = {
  background: "#c6e5e9",
  primaryText: "#202A25",
  timer: "#246c00",
  secondaryText: "#3a6f44",
  accent: "#246c00",
  pressedBackground: "#d11111",
};

const DARK_THEME = {
  background: "#0e0e0e",
  primaryText: "#ffffff",
  timer: "#60d95c",
  secondaryText: "#A8AEA9",
  accent: "#60d95c",
  pressedBackground: "#2A211D",
};

function isNightTime() {
  const hour = new Date().getHours();
  return hour >= 20 || hour < 7;
}

async function triggerStrongVibration() {
  await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
}

function formatTime(seconds: number) {
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(remainingSeconds).padStart(2, "0")}`;
}

function shouldVibrate(secondsLeft: number) {
  return (
    (secondsLeft >= 108 && secondsLeft % 4 === 0) ||
    (secondsLeft >= 68 &&
      secondsLeft <= 100 &&
      (secondsLeft - 100) % 8 === 0) ||
    (secondsLeft >= 48 && secondsLeft < 60 && secondsLeft % 4 === 0) ||
    (secondsLeft < 48 && secondsLeft > 0 && secondsLeft % 8 === 0) ||
    secondsLeft === 0
  );
}

function vibrateWithWarning() {
  if (Platform.OS === "android") {
    return;
  }

  void triggerStrongVibration().catch((error) => {
    console.warn("No se pudo activar la vibracion", error);
  });
}

export default function HomeScreen() {
  const [isNightMode, setIsNightMode] = useState(isNightTime);
  const [secondsLeft, setSecondsLeft] = useState(STARTING_SECONDS);
  const [isStopped, setIsStopped] = useState(true);
  const [isAutoPaused, setIsAutoPaused] = useState(false);
  const [autoPauseRemainingMs, setAutoPauseRemainingMs] = useState(3000);
  const serviceStarted = useRef(false);
  const secondsLeftRef = useRef(secondsLeft);
  const isAutoPausedRef = useRef(isAutoPaused);
  secondsLeftRef.current = secondsLeft;
  isAutoPausedRef.current = isAutoPaused;
  const isFinished = secondsLeft === 0;
  const theme = isNightMode ? DARK_THEME : LIGHT_THEME;

  const resetTimer = () => {
    Vibration.cancel();
    setSecondsLeft(STARTING_SECONDS);
    setIsStopped(true);
    setIsAutoPaused(false);
    setAutoPauseRemainingMs(3000);
  };

  useEffect(() => {
    if (isStopped || isAutoPaused || isFinished) {
      return;
    }

    const timer = setInterval(() => {
      setSecondsLeft((currentSeconds) => Math.max(currentSeconds - 1, 0));
    }, 1000);

    return () => clearInterval(timer);
  }, [isAutoPaused, isFinished, isStopped]);

  useEffect(() => {
    if (isStopped || isAutoPaused) {
      if (Platform.OS !== "android") {
        Vibration.cancel();
      }
    }
  }, [isAutoPaused, isStopped]);

  useEffect(() => {
    if (Platform.OS !== "android") {
      return;
    }

    if (isFinished) {
      return;
    }

    if (isStopped) {
      if (!serviceStarted.current) {
        return;
      }

      serviceStarted.current = false;
      void BackgroundTimer.stop(secondsLeftRef.current).catch((error) => {
        console.warn("No se pudo detener el servicio del temporizador", error);
        Alert.alert(
          "Error del temporizador",
          "No se pudo detener el servicio en segundo plano.",
        );
      });
      return;
    }

    serviceStarted.current = true;
    void BackgroundTimer.start(secondsLeftRef.current).catch((error) => {
      console.warn("No se pudo iniciar el servicio del temporizador", error);
      Alert.alert(
        "Error del temporizador",
        "No se pudo mantener el temporizador activo en segundo plano.",
      );
      setIsStopped(true);
    });
  }, [isFinished, isStopped]);

  useEffect(() => {
    if (Platform.OS !== "android") {
      return;
    }

    const syncBackgroundTimer = () => {
      void BackgroundTimer.getState()
        .then((backgroundState) => {
          if (!backgroundState) {
            return;
          }

          setSecondsLeft(backgroundState.secondsLeft);
          setIsStopped(!backgroundState.isRunning);
          setIsAutoPaused(backgroundState.isAutoPaused);
          setAutoPauseRemainingMs(backgroundState.autoPauseRemainingMs);
        })
        .catch((error) => {
          console.warn("No se pudo sincronizar el temporizador", error);
          Alert.alert(
            "Error del temporizador",
            "No se pudo sincronizar el tiempo restante.",
          );
        });
    };

    syncBackgroundTimer();
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") {
        syncBackgroundTimer();
      }
    });

    return () => subscription.remove();
  }, []);

  useEffect(() => {
    if (secondsLeft !== 60 || isStopped || isAutoPausedRef.current) {
      return;
    }

    setIsAutoPaused(true);
    setAutoPauseRemainingMs(3000);
    vibrateWithWarning();
    if (Platform.OS === "android") {
      return;
    }

    const pauseTimer = setTimeout(() => {
      vibrateWithWarning();
      setIsAutoPaused(false);
    }, 3000);

    return () => clearTimeout(pauseTimer);
  }, [isStopped, secondsLeft]);

  useEffect(() => {
    if (Platform.OS !== "android" || !isAutoPaused) {
      return;
    }

    const pauseTimer = setTimeout(() => {
      void BackgroundTimer.getState()
        .then((backgroundState) => {
          if (!backgroundState) {
            return;
          }

          setSecondsLeft(backgroundState.secondsLeft);
          setIsStopped(!backgroundState.isRunning);
          setIsAutoPaused(backgroundState.isAutoPaused);
          setAutoPauseRemainingMs(
            backgroundState.isAutoPaused
              ? Math.max(backgroundState.autoPauseRemainingMs, 250)
              : 0,
          );
        })
        .catch((error) => {
          console.warn("No se pudo sincronizar la pausa", error);
          Alert.alert(
            "Error del temporizador",
            "No se pudo sincronizar la pausa automática.",
          );
        });
    }, autoPauseRemainingMs);

    return () => clearTimeout(pauseTimer);
  }, [autoPauseRemainingMs, isAutoPaused]);

  useEffect(() => {
    if (Platform.OS === "android" || isStopped || isAutoPaused) {
      return;
    }

    if (!shouldVibrate(secondsLeft)) {
      return;
    }

    vibrateWithWarning();
  }, [isAutoPaused, isStopped, secondsLeft]);

  const status = isFinished
    ? "Fin"
    : isStopped
      ? "Pausado"
      : isAutoPaused
        ? "Pausa en 01:00"
        : "Continua";

  const toggleTimer = async () => {
    if (
      isStopped &&
      Platform.OS === "android" &&
      Number(Platform.Version) >= 33
    ) {
      try {
        const permission = await PermissionsAndroid.request(
          PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS,
          {
            title: "Notificacion del temporizador",
            message:
              "Se necesita una notificacion persistente para mostrar la cuenta atras al salir de la app.",
            buttonPositive: "Permitir",
          },
        );

        if (permission !== PermissionsAndroid.RESULTS.GRANTED) {
          Alert.alert(
            "Notificaciones desactivadas",
            "El temporizador seguira funcionando, pero Android podria ocultar su notificacion persistente.",
          );
        }
      } catch (error) {
        console.warn("No se pudo solicitar permiso para notificaciones", error);
        Alert.alert(
          "Notificaciones",
          "No se pudo solicitar el permiso. El temporizador se iniciara igualmente.",
        );
      }
    }

    setIsStopped((currentValue) => !currentValue);
  };

  return (
    <Pressable
      accessibilityLabel={
        isStopped ? "Reanudar" : isAutoPaused ? "Pausa automática" : "Detener"
      }
      accessibilityRole="button"
      accessibilityState={{ disabled: isFinished || isAutoPaused }}
      disabled={isFinished || isAutoPaused}
      onPress={() => void toggleTimer()}
      style={({ pressed }) => [
        styles.container,
        { backgroundColor: theme.background },
        pressed && styles.pressed,
      ]}
    >
      <SafeAreaView style={styles.safeArea}>
        <View style={styles.header}>
          <AppText style={[styles.title, { color: theme.accent }]}>
            BRUSHING TIMER
          </AppText>
          <Pressable
            accessibilityLabel="Tema"
            accessibilityRole="button"
            onPress={(event) => {
              event.stopPropagation();
              setIsNightMode((currentMode) => !currentMode);
            }}
            style={({ pressed }) => [
              styles.themeButton,
              {
                borderColor: theme.accent,
              },
              pressed && {
                backgroundColor: theme.pressedBackground,
              },
            ]}
          >
            <AppText style={[styles.resetButtonText, { color: theme.accent }]}>
              Tema
            </AppText>
          </Pressable>
        </View>
        <View style={styles.timerArea}>
          <AppText style={[styles.timer, { color: theme.timer }]}>
            {formatTime(secondsLeft)}
          </AppText>
          <View
            style={[
              styles.statusDot,
              { backgroundColor: theme.accent },
              (isStopped || isAutoPaused) && styles.statusDotStopped,
            ]}
          />
          <AppText style={[styles.status, { color: theme.secondaryText }]}>
            {status}
          </AppText>
        </View>
        <View style={styles.footer}>
          <AppText style={[styles.instruction, { color: theme.secondaryText }]}>
            {isFinished ? "Buen trabajo" : " "}
          </AppText>
          <Pressable
            accessibilityLabel="Reiniciar contador"
            accessibilityRole="button"
            onPress={(event) => {
              event.stopPropagation();
              resetTimer();
            }}
            style={({ pressed }) => [
              styles.resetButton,
              {
                borderColor: theme.accent,
              },
              pressed && {
                backgroundColor: theme.pressedBackground,
              },
            ]}
          >
            <AppText style={[styles.resetButtonText, { color: theme.accent }]}>
              Reiniciar
            </AppText>
          </Pressable>
        </View>
      </SafeAreaView>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
    paddingHorizontal: 28,
    paddingTop: 20,
    paddingBottom: 24,
    justifyContent: "space-between",
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  eyebrow: {
    fontSize: 12,
    fontWeight: "700",
    letterSpacing: 2,
  },
  title: {
    flexShrink: 1,
    fontSize: 24,
    lineHeight: 30,
    fontWeight: "600",
    alignItems: "center",
  },
  timerArea: {
    alignItems: "center",
    gap: 18,
  },
  timer: {
    fontSize: 92,
    lineHeight: 104,
    fontWeight: "300",
    letterSpacing: 1,
    fontVariant: ["tabular-nums"],
  },
  statusDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  statusDotStopped: {
    backgroundColor: "#7C837C",
  },
  status: {
    fontSize: 15,
    fontWeight: "500",
  },
  footer: {
    alignItems: "center",
    gap: 14,
  },
  instruction: {
    fontSize: 14,
    textAlign: "center",
  },
  duration: {
    fontSize: 12,
    fontWeight: "700",
    letterSpacing: 1.5,
  },
  resetButton: {
    minWidth: 112,
    alignItems: "center",
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 18,
    paddingVertical: 10,
  },
  themeButton: {
    minWidth: 52,
    alignItems: "center",
    borderWidth: 1,
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 5,
  },
  resetButtonText: {
    fontSize: 14,
    fontWeight: "700",
  },
  pressed: {
    opacity: 0.88,
  },
});
