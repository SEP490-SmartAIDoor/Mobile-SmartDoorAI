import * as React from "react";
import { useState, useRef, useEffect, useCallback } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  Platform,
  StatusBar,
  StyleSheet,
  Animated,
  Dimensions,
  ActivityIndicator,
  Alert,
  Modal,
  Image,
  SafeAreaView,
} from "react-native";
import { useRouter } from "expo-router";
import { MaterialIcons, Ionicons } from "@expo/vector-icons";
import { Camera, CameraType, FaceDetectionResult } from "expo-camera";
import * as FaceDetector from "expo-face-detector";
import { capturesStore } from "../../store/capturesStore";
import { Audio } from "expo-av";
import { Sound } from "node_modules/expo-av/build/Audio";

interface FaceData {
  bounds: {
    origin: { x: number; y: number };
    size: { width: number; height: number };
  };
  leftEyePosition?: { x: number; y: number };
  rightEyePosition?: { x: number; y: number };
  noseBasePosition?: { x: number; y: number };
  leftMouthPosition?: { x: number; y: number };
  rightMouthPosition?: { x: number; y: number };
  yawAngle?: number;
  rollAngle?: number;
}

interface PhotoData {
  uri: string;
  width: number;
  height: number;
  base64?: string;
  label?: string;
}

type CaptureState =
  | "start"
  | "center"
  | "left"
  | "right"
  | "up"
  | "down"
  | "complete";

const Captureface = () => {
  const router = useRouter();
  const saveCapturesToStore = capturesStore((state) => state.saveCaptures);

  const [hasPermission, setHasPermission] = useState<boolean | null>(null);
  const [showInstructions, setShowInstructions] = useState(true);
  const [instructionAgreed, setInstructionAgreed] = useState(false);
  const cameraRef = useRef<Camera | null>(null);
  const [facing, setFacing] = useState(CameraType.front);

  // Capture states
  const [captureState, setCaptureState] = useState<CaptureState>("start");
  const [captures, setCaptures] = useState<PhotoData[]>([]);
  const [detectedFace, setDetectedFace] = useState<FaceData | null>(null);
  const [isTakingPicture, setIsTakingPicture] = useState(false);

  const [countdownValue, setCountdownValue] = useState(3);
  const [isCountingDown, setIsCountingDown] = useState(false);
  const [stateStabilized, setStateStabilized] = useState(false);
  const countdownTimerRef = useRef<NodeJS.Timeout | null>(null);

  const [sound, setSound] = useState<Sound>();

  // Animation for arrows
  const arrowOpacity = useRef(new Animated.Value(1)).current;
  const arrowOffset = useRef(new Animated.Value(0)).current;

  // Request camera permission
  useEffect(() => {
    (async () => {
      const { status } = await Camera.requestCameraPermissionsAsync();
      setHasPermission(status === "granted");
    })();
  }, []);

  // Animation for arrows
  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(arrowOpacity, {
          toValue: 0.3,
          duration: 1000,
          useNativeDriver: true,
        }),
        Animated.timing(arrowOpacity, {
          toValue: 1,
          duration: 1000,
          useNativeDriver: true,
        }),
      ])
    ).start();

    Animated.loop(
      Animated.sequence([
        Animated.timing(arrowOffset, {
          toValue: 10,
          duration: 1000,
          useNativeDriver: true,
        }),
        Animated.timing(arrowOffset, {
          toValue: 0,
          duration: 1000,
          useNativeDriver: true,
        }),
      ])
    ).start();
  }, [captureState]);

  // Clean up timers
  useEffect(() => {
    return () => {
      if (countdownTimerRef.current) {
        clearInterval(countdownTimerRef.current);
      }
    };
  }, []);

  // Debug state for logging in dev mode
  const [debugInfo, setDebugInfo] = useState("");

  const startCountdown = useCallback(() => {
    if (isCountingDown || stateStabilized) return;

    setIsCountingDown(true);
    setCountdownValue(3);

    // Clear previous timer if exists
    if (countdownTimerRef.current) {
      clearInterval(countdownTimerRef.current);
    }

    countdownTimerRef.current = setInterval(() => {
      setCountdownValue((prev) => {
        if (prev <= 1) {
          // When countdown ends
          clearInterval(countdownTimerRef.current!);
          setIsCountingDown(false);
          setStateStabilized(true);
          // Take picture when countdown ends
          takePicture();
          return 3;
        }
        return prev - 1;
      });
    }, 1000);
  }, [isCountingDown, stateStabilized]);

  const countdownOverlayContent = () => (
    <View style={countdownStyles.countdownContainer}>
      <View style={countdownStyles.countdownBox}>
        <Text style={countdownStyles.countdownInstructions}>
          Giữ nguyên khuôn mặt
        </Text>
        <Text style={countdownStyles.countdownText}>{countdownValue}</Text>
      </View>
    </View>
  );

  async function playCaptureSound() {
    const { sound } = await Audio.Sound.createAsync(
      require("../../assets/audio/capture.mp3")
    );
    setSound(sound);

    await sound.playAsync();
  }

  async function playSuccessSound() {
    const { sound } = await Audio.Sound.createAsync(
      require("../../assets/audio/success.mp3")
    );
    setSound(sound);

    await sound.playAsync();
  }

  useEffect(() => {
    return sound
      ? () => {
          sound.unloadAsync();
        }
      : undefined;
  }, [sound]);

  const getStatusText = () => {
    if (isCountingDown) {
      return "Giữ nguyên - đang chụp ảnh";
    }

    switch (captureState) {
      case "start":
        return "Chuẩn bị chụp ảnh";
      case "center":
        return "Vui lòng nhìn THẲNG vào camera";
      case "left":
        return "Vui lòng nhìn sang TRÁI";
      case "right":
        return "Vui lòng nhìn sang PHẢI";
      case "up":
        return "Vui lòng nhìn LÊN TRÊN, nghiêng TRÁI một chút";
      case "down":
        return "Vui lòng nhìn XUỐNG DƯỚI, nghiêng TRÁI một chút";
      case "complete":
        return "Hoàn thành! Đang xử lý...";
      default:
        return "";
    }
  };

  const getCurrentStepDescription = () => {
    switch (captureState) {
      case "center":
        return "Bước 1/5: Hướng mặt thẳng vào camera";
      case "left":
        return "Bước 2/5: Xoay mặt sang trái";
      case "right":
        return "Bước 3/5: Xoay mặt sang phải";
      case "up":
        return "Bước 4/5: Ngước mặt lên trên và xoay trái";
      case "down":
        return "Bước 5/5: Cúi mặt xuống dưới và xoay trái";
      default:
        return "";
    }
  };

  const checkFaceOrientation = (face: FaceData) => {
    if (!face || isTakingPicture) return;

    const rawYaw = face.yawAngle ?? 0;
    const normalizedYaw = rawYaw > 180 ? rawYaw - 360 : rawYaw;
    const adjustedYaw =
      facing === CameraType.front ? -normalizedYaw : normalizedYaw;

    const rollAngle = face.rollAngle ?? 0;
    const normalizedRoll = rollAngle > 180 ? rollAngle - 360 : rollAngle;
    const adjustedRoll =
      facing === CameraType.front ? -normalizedRoll : normalizedRoll;

    let isLookingUp = false;
    let isLookingDown = false;
    let isLookingLeft = false;
    let isLookingRight = false;
    let isLookingStraight = false;

    const thresholdLeft = 12;
    const thresholdRight = -12;

    isLookingLeft = adjustedYaw > thresholdLeft;
    isLookingRight = adjustedYaw < thresholdRight;

    let upDownScore = 0;
    let normalizedNoseOffset = 0;

    if (
      face.leftEyePosition &&
      face.rightEyePosition &&
      face.noseBasePosition &&
      face.leftMouthPosition &&
      face.rightMouthPosition
    ) {
      const eyesCenterY =
        (face.leftEyePosition.y + face.rightEyePosition.y) / 2;
      const mouthCenterY =
        (face.leftMouthPosition.y + face.rightMouthPosition.y) / 2;

      const faceHeight = mouthCenterY - eyesCenterY;

      const eyeMouthMidpointY = eyesCenterY + (mouthCenterY - eyesCenterY) / 2;
      const noseOffsetFromMidpoint =
        face.noseBasePosition.y - eyeMouthMidpointY;

      normalizedNoseOffset = noseOffsetFromMidpoint / faceHeight;

      upDownScore = normalizedNoseOffset * 2 + adjustedRoll / 45;
    } else {
      upDownScore = adjustedRoll / 30;
    }

    const thresholdUp = -0.15;
    const thresholdDown = 0.18;

    isLookingUp = upDownScore < thresholdUp;
    isLookingDown = upDownScore > thresholdDown;

    const centerThresholdYaw = 10;

    isLookingStraight =
      Math.abs(adjustedYaw) < centerThresholdYaw &&
      !isLookingUp &&
      !isLookingDown;

    // Debug info for development
    if (__DEV__) {
      setDebugInfo(
        `Yaw: ${adjustedYaw.toFixed(2)}, Roll: ${adjustedRoll.toFixed(2)}, 
         Nose offset: ${normalizedNoseOffset.toFixed(4)},
         Up/Down Score: ${upDownScore.toFixed(4)},
         Thresholds: C(${centerThresholdYaw}), L(${thresholdLeft}), R(${thresholdRight}), U(${thresholdUp}), D(${thresholdDown}),
         Straight: ${isLookingStraight}, L: ${isLookingLeft}, R: ${isLookingRight}, 
         Up: ${isLookingUp}, Down: ${isLookingDown}, 
         State: ${captureState}, Countdown: ${
          isCountingDown ? countdownValue : "N/A"
        }`
      );
    }

    if (isCountingDown) {
      let shouldCancelCountdown = false;

      if (captureState === "center" && !isLookingStraight) {
        shouldCancelCountdown = true;
      } else if (captureState === "left" && !isLookingLeft) {
        shouldCancelCountdown = true;
      } else if (captureState === "right" && !isLookingRight) {
        shouldCancelCountdown = true;
      } else if (captureState === "up" && !isLookingUp) {
        shouldCancelCountdown = true;
      } else if (captureState === "down" && !isLookingDown) {
        shouldCancelCountdown = true;
      }

      if (shouldCancelCountdown) {
        if (countdownTimerRef.current) {
          clearInterval(countdownTimerRef.current);
          countdownTimerRef.current = null;
        }
        setIsCountingDown(false);
        setCountdownValue(3);
        return;
      }

      return;
    }

    let newCaptureState = captureState;

    if (captureState === "start") {
      newCaptureState = "center";
    } else if (
      captureState === "center" &&
      isLookingStraight &&
      !stateStabilized
    ) {
      startCountdown();
    } else if (captureState === "center" && stateStabilized) {
      newCaptureState = "left";
      setStateStabilized(false);
    } else if (captureState === "left" && isLookingLeft && !stateStabilized) {
      startCountdown();
    } else if (captureState === "left" && stateStabilized) {
      newCaptureState = "right";
      setStateStabilized(false);
    } else if (captureState === "right" && isLookingRight && !stateStabilized) {
      startCountdown();
    } else if (captureState === "right" && stateStabilized) {
      newCaptureState = "up";
      setStateStabilized(false);
    } else if (captureState === "up" && isLookingUp && !stateStabilized) {
      startCountdown();
    } else if (captureState === "up" && stateStabilized) {
      newCaptureState = "down";
      setStateStabilized(false);
    } else if (captureState === "down" && isLookingDown && !stateStabilized) {
      startCountdown();
    } else if (captureState === "down" && stateStabilized) {
      newCaptureState = "complete";
      setStateStabilized(false);
      playSuccessSound();

      // Wait to show completion state then navigate
      setTimeout(() => {
        // Save captured images to global store
        saveCapturesToStore(captures);

        // Navigate to preview page
        router.push("/(face-register)/preview-face");
      }, 1500);
    }

    if (newCaptureState !== captureState) {
      setCaptureState(newCaptureState);
    }
  };

  const handleFacesDetected = (event: FaceDetectionResult) => {
    if (!instructionAgreed) return;

    const { faces } = event;
    if (faces && faces.length > 0) {
      const faceData = faces[0] as unknown as FaceData;
      if (faceData && faceData.bounds && faceData.bounds.size) {
        setDetectedFace(faceData);
        if (captureState !== "complete") {
          checkFaceOrientation(faceData);
        }
      }
    } else {
      setDetectedFace(null);
    }
  };

  // Handle back button press
  const handleBackPress = () => {
    // If in the capture process (after "start" and before "complete")
    if (captureState !== "start" && captureState !== "complete") {
      Alert.alert(
        "Xác nhận hủy",
        "Bạn có chắc chắn muốn dừng quá trình chụp ảnh xác thực khuôn mặt?",
        [
          {
            text: "Tiếp tục chụp",
            style: "cancel",
          },
          {
            text: "Dừng lại",
            style: "destructive",
            onPress: () => router.back(),
          },
        ],
        { cancelable: true }
      );
    } else {
      router.back();
    }
  };

  // Sửa hàm takePicture trong component Captureface
  const takePicture = async () => {
    if (cameraRef.current && !isTakingPicture) {
      setIsTakingPicture(true);
      try {
        const photo = await cameraRef.current.takePictureAsync({
          quality: 0.85,
          base64: true,
        });

        let photoLabel = captureState;

        if (photoLabel === "start") {
          photoLabel = "center";
        }

        const labeledPhoto = {
          ...photo,
          label: photoLabel,
        };

        console.log(`Chụp ảnh với nhãn: ${photoLabel}`);

        setCaptures((prevCaptures) => [...prevCaptures, labeledPhoto]);
        playCaptureSound();
        await new Promise((resolve) => setTimeout(resolve, 500));
      } catch (error) {
        console.error("Error taking photo:", error);
      } finally {
        setIsTakingPicture(false);
      }
    }
  };
  const handleInstructionAgree = () => {
    setInstructionAgreed(true);
    setShowInstructions(false);
  };

  if (hasPermission === null) {
    return <View />;
  }

  if (hasPermission === false) {
    return (
      <SafeAreaView style={styles.permissionContainer}>
        <Text style={styles.whiteText}>Không có quyền truy cập camera</Text>
        <TouchableOpacity
          onPress={async () => {
            const { status } = await Camera.requestCameraPermissionsAsync();
            setHasPermission(status === "granted");
          }}
          style={styles.permissionButton}
        >
          <Text style={styles.whiteText}>Cấp quyền camera</Text>
        </TouchableOpacity>
      </SafeAreaView>
    );
  }

  const getArrowTransformStyle = () => {
    if (captureState === "left") {
      return {
        transform: [
          {
            translateX: arrowOffset.interpolate({
              inputRange: [0, 10],
              outputRange: [-10, 0],
            }),
          },
        ],
      };
    } else if (captureState === "right") {
      return {
        transform: [{ translateX: arrowOffset }],
      };
    } else if (captureState === "up") {
      return {
        transform: [
          {
            translateY: arrowOffset.interpolate({
              inputRange: [0, 10],
              outputRange: [-10, 0],
            }),
          },
        ],
      };
    } else if (captureState === "down") {
      return {
        transform: [{ translateY: arrowOffset }],
      };
    }
    return {};
  };

  const windowWidth = Dimensions.get("window").width;
  const aspectRatio = 3 / 4;
  const cameraWidth = windowWidth;
  const cameraHeight = cameraWidth / aspectRatio;

  return (
    <SafeAreaView
      style={[
        styles.container,
        { paddingTop: Platform.OS === "android" ? StatusBar.currentHeight : 0 },
      ]}
    >
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerContent}>
          <TouchableOpacity onPress={handleBackPress} style={styles.backButton}>
            <MaterialIcons name="arrow-back" size={24} color="white" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Xác thực khuôn mặt</Text>
        </View>
      </View>

      {/* Camera View with Overlay */}
      <View style={styles.cameraContainer}>
        <Camera
          ref={cameraRef}
          style={[styles.camera, { height: cameraHeight, width: cameraWidth }]}
          type={facing}
          onFacesDetected={handleFacesDetected}
          faceDetectorSettings={{
            mode: FaceDetector.FaceDetectorMode.fast,
            detectLandmarks: FaceDetector.FaceDetectorLandmarks.all,
            runClassifications: FaceDetector.FaceDetectorClassifications.all,
            minDetectionInterval: 300,
            tracking: true,
          }}
          ratio="4:3"
        >
          {instructionAgreed && (
            <View style={styles.overlay}>
              <View style={styles.overlayContent}>
                {captureState !== "start" && (
                  <View style={styles.stepIndicator}>
                    <Text style={styles.stepText}>
                      {getCurrentStepDescription()}
                    </Text>
                  </View>
                )}

                <View style={styles.cameraFrame}>
                  <View style={styles.cornerTL}>
                    <View style={styles.cornerHorizontal} />
                    <View style={styles.cornerVertical} />
                  </View>
                  <View style={styles.cornerTR}>
                    <View style={styles.cornerHorizontal} />
                    <View style={styles.cornerVertical} />
                  </View>
                  <View style={styles.cornerBL}>
                    <View style={styles.cornerHorizontal} />
                    <View style={styles.cornerVertical} />
                  </View>
                  <View style={styles.cornerBR}>
                    <View style={styles.cornerHorizontal} />
                    <View style={styles.cornerVertical} />
                  </View>
                  {captureState !== "complete" && captureState !== "start" && (
                    <Animated.View
                      style={[
                        styles.arrow,
                        { opacity: arrowOpacity },
                        getArrowTransformStyle(),
                        captureState === "left" && styles.arrowLeft,
                        captureState === "right" && styles.arrowRight,
                        captureState === "up" && styles.arrowUp,
                        captureState === "down" && styles.arrowDown,
                      ]}
                    >
                      <MaterialIcons
                        name={
                          captureState === "left"
                            ? "arrow-back"
                            : captureState === "right"
                            ? "arrow-forward"
                            : captureState === "up"
                            ? "arrow-upward"
                            : "arrow-downward"
                        }
                        size={40}
                        color="white"
                      />
                    </Animated.View>
                  )}
                </View>
                {isCountingDown && countdownOverlayContent()}
                <Text style={styles.statusText}>{getStatusText()}</Text>

                <View style={styles.progressContainer}>
                  <View
                    style={[
                      styles.progressBar,
                      (captureState === "center" ||
                        captureState === "left" ||
                        captureState === "right" ||
                        captureState === "up" ||
                        captureState === "down" ||
                        captureState === "complete") &&
                        styles.progressBarFull,
                    ]}
                  />
                  <View
                    style={[
                      styles.progressBar,
                      (captureState === "left" ||
                        captureState === "right" ||
                        captureState === "up" ||
                        captureState === "down" ||
                        captureState === "complete") &&
                        styles.progressBarFull,
                    ]}
                  />
                  <View
                    style={[
                      styles.progressBar,
                      (captureState === "right" ||
                        captureState === "up" ||
                        captureState === "down" ||
                        captureState === "complete") &&
                        styles.progressBarFull,
                    ]}
                  />
                  <View
                    style={[
                      styles.progressBar,
                      (captureState === "up" ||
                        captureState === "down" ||
                        captureState === "complete") &&
                        styles.progressBarFull,
                    ]}
                  />
                  <View
                    style={[
                      styles.progressBar,
                      (captureState === "down" ||
                        captureState === "complete") &&
                        styles.progressBarFull,
                    ]}
                  />
                </View>
              </View>
            </View>
          )}
        </Camera>
      </View>

      {/* Loading overlay when saving photos */}
      {isTakingPicture && (
        <View style={styles.loadingOverlay}>
          <ActivityIndicator size="large" color="white" />
          <Text style={styles.loadingText}>Đang xử lý...</Text>
        </View>
      )}

      {/* Enhanced Instruction Modal */}
      {showInstructions && (
        <Modal
          visible={showInstructions}
          animationType="fade"
          transparent={true}
        >
          <View style={instructionStyles.modalOverlay}>
            <View style={instructionStyles.instructionCard}>
              <View style={instructionStyles.instructionHeader}>
                <Text style={instructionStyles.instructionTitle}>
                  Hướng dẫn xác thực khuôn mặt
                </Text>
                <TouchableOpacity onPress={() => setShowInstructions(false)}>
                  <MaterialIcons name="close" size={24} color="white" />
                </TouchableOpacity>
              </View>

              <View style={instructionStyles.instructionContent}>
                <View style={instructionStyles.infoItem}>
                  <View style={instructionStyles.iconContainer}>
                    <Ionicons name="sunny" size={24} color="#FFD700" />
                  </View>
                  <Text style={instructionStyles.infoText}>
                    Đảm bảo bạn ở nơi có đủ ánh sáng để camera có thể nhận diện
                    rõ khuôn mặt
                  </Text>
                </View>

                <View style={instructionStyles.infoItem}>
                  <View style={instructionStyles.iconContainer}>
                    <Ionicons name="glasses-outline" size={24} color="white" />
                  </View>
                  <Text style={instructionStyles.infoText}>
                    Tháo kính, mũ và các vật che khuôn mặt khác trước khi bắt
                    đầu
                  </Text>
                </View>

                <View style={instructionStyles.infoItem}>
                  <View style={instructionStyles.iconContainer}>
                    <Ionicons
                      name="phone-portrait-outline"
                      size={24}
                      color="white"
                    />
                  </View>
                  <Text style={instructionStyles.infoText}>
                    Giữ điện thoại ở khoảng cách 30-50cm từ khuôn mặt của bạn
                  </Text>
                </View>

                <View style={instructionStyles.infoItem}>
                  <View style={instructionStyles.iconContainer}>
                    <Ionicons name="sync-outline" size={24} color="white" />
                  </View>
                  <Text style={instructionStyles.infoText}>
                    Quá trình sẽ yêu cầu bạn nhìn thẳng và xoay mặt theo các
                    hướng khác nhau
                  </Text>
                </View>

                <View style={instructionStyles.privacyNote}>
                  <Ionicons
                    name="shield-checkmark-outline"
                    size={20}
                    color="#e63946"
                  />
                  <Text style={instructionStyles.privacyText}>
                    Dữ liệu khuôn mặt của bạn được mã hóa và chỉ được sử dụng
                    cho mục đích xác thực danh tính
                  </Text>
                </View>
              </View>

              <TouchableOpacity
                style={instructionStyles.agreeButton}
                onPress={handleInstructionAgree}
              >
                <Text style={instructionStyles.agreeButtonText}>
                  Tôi đồng ý và tiếp tục
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </Modal>
      )}
    </SafeAreaView>
  );
};

// Styles for the enhanced instruction modal
const instructionStyles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.8)",
    justifyContent: "center",
    alignItems: "center",
  },
  instructionCard: {
    width: "85%",
    backgroundColor: "#1A1A1A",
    borderRadius: 16,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "#333333",
  },
  instructionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#333333",
    backgroundColor: "#0a0a0a",
  },
  instructionTitle: {
    fontSize: 18,
    fontWeight: "600",
    color: "white",
  },
  instructionContent: {
    padding: 20,
  },
  infoItem: {
    flexDirection: "row",
    alignItems: "flex-start",
    marginBottom: 20,
  },
  iconContainer: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: "rgba(230, 57, 70, 0.2)",
    alignItems: "center",
    justifyContent: "center",
    marginRight: 12,
  },
  infoText: {
    fontSize: 15,
    color: "#E0E0E0",
    flex: 1,
    lineHeight: 22,
  },
  privacyNote: {
    flexDirection: "row",
    backgroundColor: "rgba(230, 57, 70, 0.1)",
    padding: 12,
    borderRadius: 8,
    marginTop: 12,
    alignItems: "flex-start",
  },
  privacyText: {
    color: "#A0A0A0",
    fontSize: 13,
    marginLeft: 8,
    flex: 1,
    lineHeight: 18,
  },
  agreeButton: {
    backgroundColor: "#e63946",
    padding: 16,
    alignItems: "center",
  },
  agreeButtonText: {
    color: "white",
    fontSize: 16,
    fontWeight: "600",
  },
});

// Styles for countdown
const countdownStyles = StyleSheet.create({
  countdownContainer: {
    position: "absolute",
    top: 90,
    left: 0,
    right: 0,
    alignItems: "center",
    zIndex: 100,
  },
  countdownBox: {
    backgroundColor: "rgba(10, 10, 10, 0.8)",
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 12,
    alignItems: "center",
    borderWidth: 1,
    borderColor: "#e63946",
  },
  countdownText: {
    fontSize: 42,
    fontWeight: "bold",
    color: "white",
  },
  countdownInstructions: {
    fontSize: 16,
    color: "white",
    marginBottom: 5,
    textAlign: "center",
  },
});

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#0a0a0a",
  },
  permissionContainer: {
    flex: 1,
    backgroundColor: "#0a0a0a",
    justifyContent: "center",
    alignItems: "center",
  },
  permissionButton: {
    marginTop: 16,
    backgroundColor: "#e63946",
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  whiteText: {
    color: "white",
    fontSize: 16,
  },
  header: {
    zIndex: 10,
    backgroundColor: "#121212",
  },
  headerContent: {
    flexDirection: "row",
    alignItems: "center",
    height: 64,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#333333",
  },
  backButton: {
    padding: 8,
  },
  headerTitle: {
    color: "white",
    fontSize: 20,
    marginLeft: 8,
    fontWeight: "500",
  },
  cameraContainer: {
    flex: 1,
    backgroundColor: "black",
    justifyContent: "center",
    alignItems: "center",
    overflow: "hidden",
  },
  camera: {},
  overlay: {
    flex: 1,
    backgroundColor: "transparent",
  },
  overlayContent: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  stepIndicator: {
    position: "absolute",
    top: 20,
    left: 0,
    right: 0,
    alignItems: "center",
    backgroundColor: "rgba(10, 10, 10, 0.7)",
    paddingVertical: 8,
  },
  stepText: {
    color: "white",
    fontSize: 16,
    fontWeight: "600",
  },
  cameraFrame: {
    width: 256,
    height: 384,
    position: "relative",
  },
  cornerTL: {
    position: "absolute",
    top: 0,
    left: 0,
    width: 40,
    height: 40,
    transform: [{ rotate: "0deg" }],
  },
  cornerTR: {
    position: "absolute",
    top: 0,
    right: 0,
    width: 40,
    height: 40,
    transform: [{ rotate: "90deg" }],
  },
  cornerBR: {
    position: "absolute",
    bottom: 0,
    right: 0,
    width: 40,
    height: 40,
    transform: [{ rotate: "180deg" }],
  },
  cornerBL: {
    position: "absolute",
    bottom: 0,
    left: 0,
    width: 40,
    height: 40,
    transform: [{ rotate: "270deg" }],
  },
  cornerHorizontal: {
    position: "absolute",
    width: 20,
    height: 3,
    backgroundColor: "white",
  },
  cornerVertical: {
    position: "absolute",
    width: 3,
    height: 20,
    backgroundColor: "white",
  },
  statusText: {
    color: "white",
    fontSize: 18,
    fontWeight: "bold",
    marginTop: 20,
    textAlign: "center",
    textShadowColor: "rgba(0, 0, 0, 0.5)",
    textShadowOffset: { width: 1, height: 1 },
    textShadowRadius: 2,
  },
  debugText: {
    color: "#00FF00",
    fontSize: 12,
    marginTop: 8,
    textAlign: "center",
    fontFamily: Platform.OS === "ios" ? "Courier" : "monospace",
  },
  arrow: {
    position: "absolute",
    alignItems: "center",
    justifyContent: "center",
  },
  arrowLeft: {
    left: 0,
    top: "50%",
    marginTop: -20,
    marginLeft: -45,
  },
  arrowRight: {
    right: 0,
    top: "50%",
    marginTop: -20,
    marginRight: -45,
  },
  arrowUp: {
    top: 0,
    left: "50%",
    marginTop: -45,
    marginLeft: -20,
  },
  arrowDown: {
    bottom: 0,
    left: "50%",
    marginBottom: -45,
    marginLeft: -20,
  },
  progressContainer: {
    flexDirection: "row",
    marginTop: 24,
    backgroundColor: "rgba(10, 10, 10, 0.6)",
    borderRadius: 12,
    padding: 6,
  },
  progressBar: {
    width: 36,
    height: 6,
    backgroundColor: "rgba(255, 255, 255, 0.3)",
    marginHorizontal: 3,
    borderRadius: 3,
  },
  progressBarFull: {
    backgroundColor: "#e63946",
  },
  bottomSection: {
    backgroundColor: "#0a0a0a",
    height: 60,
  },
  loadingOverlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "rgba(10, 10, 10, 0.8)",
    justifyContent: "center",
    alignItems: "center",
    zIndex: 200,
  },
  loadingText: {
    marginTop: 10,
    fontSize: 18,
    color: "white",
  },
});

export default Captureface;
