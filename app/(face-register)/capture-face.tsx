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
} from "react-native";
import { useRouter } from "expo-router";
import { MaterialIcons } from "@expo/vector-icons";
import { Camera, CameraType, FaceDetectionResult } from "expo-camera";
import * as FaceDetector from "expo-face-detector";
import { capturesStore } from "../../store/capturesStore";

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
  const saveCapturesToStore = capturesStore(state => state.saveCaptures);

  const [hasPermission, setHasPermission] = useState<boolean | null>(null);
  const [showGuide, setShowGuide] = useState(true);
  const cameraRef = useRef<Camera | null>(null);
  const [facing, setFacing] = useState(CameraType.front);

  // Trạng thái chụp mặt
  const [captureState, setCaptureState] = useState<CaptureState>("start");
  const [captures, setCaptures] = useState<PhotoData[]>([]);
  const [detectedFace, setDetectedFace] = useState<FaceData | null>(null);
  const [isTakingPicture, setIsTakingPicture] = useState(false);

  const [countdownValue, setCountdownValue] = useState(3);
  const [isCountingDown, setIsCountingDown] = useState(false);
  const [stateStabilized, setStateStabilized] = useState(false);
  const countdownTimerRef = useRef<NodeJS.Timeout | null>(null);

  const [showReviewScreen, setShowReviewScreen] = useState(false);

  // Animation cho mũi tên
  const arrowOpacity = useRef(new Animated.Value(1)).current;
  const arrowOffset = useRef(new Animated.Value(0)).current;

  // Yêu cầu quyền truy cập camera
  useEffect(() => {
    (async () => {
      const { status } = await Camera.requestCameraPermissionsAsync();
      setHasPermission(status === "granted");
    })();
  }, []);

  // Tự động ẩn card hướng dẫn sau 5 giây
  useEffect(() => {
    if (showGuide) {
      const timer = setTimeout(() => {
        setShowGuide(false);
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [showGuide]);

  // Animation cho mũi tên
  useEffect(() => {
    // Tạo animation nhấp nháy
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

    // Tạo animation chuyển động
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

  useEffect(() => {
    return () => {
      if (countdownTimerRef.current) {
        clearInterval(countdownTimerRef.current);
      }
    };
  }, []);

  // Debug state for logging
  const [debugInfo, setDebugInfo] = useState("");

  const startCountdown = useCallback(() => {
    if (isCountingDown || stateStabilized) return;

    setIsCountingDown(true);
    setCountdownValue(3);

    // Xóa bộ đếm thời gian trước đó nếu có
    if (countdownTimerRef.current) {
      clearInterval(countdownTimerRef.current);
    }

    countdownTimerRef.current = setInterval(() => {
      setCountdownValue((prev) => {
        if (prev <= 1) {
          // Khi đếm ngược kết thúc
          clearInterval(countdownTimerRef.current!);
          setIsCountingDown(false);
          setStateStabilized(true);
          // Chụp ảnh khi đếm ngược kết thúc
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
        return "Vui lòng nhìn LÊN TRÊN nhưng nghiêng một chút sang TRÁI";
      case "down":
        return "Vui lòng nhìn XUỐNG DƯỚI nhưng nghiêng một chút sang TRÁI";
      case "complete":
        return "Hoàn thành! Đang xử lý cho bạn...";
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
      upDownScore = adjustedRoll / 30; // Chuẩn hóa mạnh hơn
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

    // Debug info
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
      
      // Chờ một chút để hiển thị trạng thái hoàn thành rồi chuyển trang
      setTimeout(() => {
        // Lưu danh sách ảnh vào store toàn cục
        saveCapturesToStore(captures);
        
        // Chuyển đến trang xem trước
        router.push("/(face-register)/preview-face");
      }, 1500);
    }

    if (newCaptureState !== captureState) {
      setCaptureState(newCaptureState);
    }
  };

  const handleFacesDetected = (event: FaceDetectionResult) => {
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

  // Xử lý khi người dùng nhấn nút back
  const handleBackPress = () => {
    // Nếu đang trong quá trình chụp (sau trạng thái "start" và trước "complete")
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

  const takePicture = async () => {
    if (cameraRef.current && !isTakingPicture) {
      setIsTakingPicture(true);
      try {
        
        const photo = await cameraRef.current.takePictureAsync({
          quality: 0.85,
          base64: true,
        });

        // Thêm nhãn cho ảnh dựa vào trạng thái hiện tại
        const labeledPhoto = {
          ...photo,
          label: captureState,
        };

        setCaptures((prevCaptures) => [...prevCaptures, labeledPhoto]);
        await new Promise((resolve) => setTimeout(resolve, 500));
      } catch (error) {
        console.error("Error taking photo:", error);
      } finally {
        setIsTakingPicture(false);
      }
    }
  };

  if (hasPermission === null) {
    return <View />;
  }

  if (hasPermission === false) {
    return (
      <View style={styles.permissionContainer}>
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
      </View>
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
    <View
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
          <Text style={styles.headerTitle}>Chụp ảnh khuôn mặt</Text>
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
          <View style={styles.overlay}>
            <View style={styles.overlayContent}>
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
              {__DEV__ && detectedFace && (
                <>
                  {detectedFace.leftEyePosition && (
                    <View
                      style={{
                        position: "absolute",
                        left: detectedFace.leftEyePosition.x,
                        top: detectedFace.leftEyePosition.y,
                        width: 8,
                        height: 8,
                        borderRadius: 4,
                        backgroundColor: "blue",
                      }}
                    />
                  )}
                  {detectedFace.rightEyePosition && (
                    <View
                      style={{
                        position: "absolute",
                        left: detectedFace.rightEyePosition.x,
                        top: detectedFace.rightEyePosition.y,
                        width: 8,
                        height: 8,
                        borderRadius: 4,
                        backgroundColor: "blue",
                      }}
                    />
                  )}
                  {detectedFace.noseBasePosition && (
                    <View
                      style={{
                        position: "absolute",
                        left: detectedFace.noseBasePosition.x,
                        top: detectedFace.noseBasePosition.y,
                        width: 8,
                        height: 8,
                        borderRadius: 4,
                        backgroundColor: "red",
                      }}
                    />
                  )}
                  {detectedFace.leftMouthPosition && (
                    <View
                      style={{
                        position: "absolute",
                        left: detectedFace.leftMouthPosition.x,
                        top: detectedFace.leftMouthPosition.y,
                        width: 8,
                        height: 8,
                        borderRadius: 4,
                        backgroundColor: "green",
                      }}
                    />
                  )}
                  {detectedFace.rightMouthPosition && (
                    <View
                      style={{
                        position: "absolute",
                        left: detectedFace.rightMouthPosition.x,
                        top: detectedFace.rightMouthPosition.y,
                        width: 8,
                        height: 8,
                        borderRadius: 4,
                        backgroundColor: "green",
                      }}
                    />
                  )}
                  <View
                    style={{
                      position: "absolute",
                      left: 20,
                      top: 20,
                      backgroundColor: "rgba(0,0,0,0.5)",
                      padding: 8,
                      borderRadius: 4,
                    }}
                  >
                    <Text style={{ color: "white", fontSize: 12 }}>
                      YawAngle: {(detectedFace.yawAngle || 0).toFixed(1)}°
                    </Text>
                    <Text style={{ color: "white", fontSize: 12 }}>
                      RollAngle: {(detectedFace.rollAngle || 0).toFixed(1)}°
                    </Text>
                  </View>
                </>
              )}
              <View style={styles.progressContainer}>
                <View style={[styles.progressBar, styles.progressBarFull]} />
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
                    (captureState === "down" || captureState === "complete") &&
                      styles.progressBarFull,
                  ]}
                />
              </View>
            </View>
          </View>
        </Camera>
      </View>

      {/* Overlay loading khi lưu file */}
      {isTakingPicture && (
        <View style={styles.loadingOverlay}>
          <ActivityIndicator size="large" color="white" />
          <Text style={styles.loadingText}>Đang xử lý...</Text>
        </View>
      )}

      {/* Guide Overlay - đã sửa thành dạng overlay trên toàn màn hình */}
      {showGuide && (
        <View style={styles.guideOverlay}>
          <View style={styles.guideCard}>
            <View style={styles.guideHeader}>
              <Text style={styles.guideTitle}>Hướng dẫn chụp ảnh</Text>
              <TouchableOpacity onPress={() => setShowGuide(false)}>
                <MaterialIcons name="close" size={24} color="black" />
              </TouchableOpacity>
            </View>
            <View>
              <Text style={styles.guideText}>
                Làm theo hướng dẫn để chụp ảnh khuôn mặt
              </Text>
              <Text style={styles.guideSubtext}>
                Vui lòng nhìn theo hướng mũi tên để chụp đủ các góc khuôn mặt
              </Text>
            </View>
          </View>
        </View>
      )}
    </View>
  );
};

const additionalStyles = StyleSheet.create({
  countdownOverlay: {
    position: "absolute",
    width: "100%",
    height: "100%",
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "rgba(0, 0, 0, 0.5)",
    zIndex: 100,
  },
  countdownText: {
    fontSize: 80,
    fontWeight: "bold",
    color: "white",
    textShadowColor: "rgba(0, 0, 0, 0.75)",
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 5,
  },
});

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#121212",
  },
  permissionContainer: {
    flex: 1,
    backgroundColor: "#121212",
    justifyContent: "center",
    alignItems: "center",
  },
  permissionButton: {
    marginTop: 16,
    backgroundColor: "#3B82F6",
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
    borderBottomColor: "#333",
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
    left: -60,
    top: "50%",
    marginTop: -20,
  },
  arrowRight: {
    right: -60,
    top: "50%",
    marginTop: -20,
  },
  arrowUp: {
    top: -60,
    left: "50%",
    marginLeft: -20,
  },
  arrowDown: {
    bottom: -60,
    left: "50%",
    marginLeft: -20,
  },
  progressContainer: {
    flexDirection: "row",
    marginTop: 16,
  },
  progressBar: {
    width: 30,
    height: 4,
    backgroundColor: "rgba(255, 255, 255, 0.3)",
    marginHorizontal: 2,
    borderRadius: 2,
  },
  progressBarFull: {
    backgroundColor: "#3B82F6",
  },
  bottomSection: {
    backgroundColor: "#121212",
    height: 60, // Giảm chiều cao vì đã bỏ nút manual capture
  },
  countdownOverlay: additionalStyles.countdownOverlay,
  countdownText: additionalStyles.countdownText,
  loadingOverlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "center",
    alignItems: "center",
    zIndex: 200,
  },
  loadingText: {
    marginTop: 10,
    fontSize: 18,
    color: "white",
  },
  // Styles mới cho card hướng dẫn dạng overlay
  guideOverlay: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: "rgba(0,0,0,0.7)",
    justifyContent: "center",
    alignItems: "center",
    zIndex: 300,
  },
  guideCard: {
    width: "85%",
    backgroundColor: "white",
    borderRadius: 12,
    padding: 20,
    elevation: 5,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
  },
  guideHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  guideTitle: {
    fontSize: 20,
    fontWeight: "600",
  },
  guideText: {
    textAlign: "center",
    fontSize: 16,
    marginBottom: 12,
  },
  guideSubtext: {
    textAlign: "center",
    fontSize: 14,
    color: "#666",
  },
});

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
    backgroundColor: "rgba(0, 0, 0, 0.7)",
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 10,
    alignItems: "center",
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

export default Captureface;
