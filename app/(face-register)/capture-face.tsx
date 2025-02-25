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
} from "react-native";
import { useRouter } from "expo-router";
import { MaterialIcons } from "@expo/vector-icons";
import { Camera, CameraType, FaceDetectionResult } from "expo-camera";
import * as FaceDetector from "expo-face-detector";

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
        <Text style={countdownStyles.countdownInstructions}>Giữ nguyên khuôn mặt</Text>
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
        return "Vui lòng nhìn LÊN TRÊN";
      case "down":
        return "Vui lòng nhìn XUỐNG DƯỚI";
      case "complete":
        return "Hoàn thành! Đã chụp xong";
      default:
        return "";
    }
  };

  const checkFaceOrientation = (face: FaceData) => {
    if (!face || isTakingPicture) return;

    // Xử lý trái/phải dựa trên yaw
    const rawYaw = face.yawAngle ?? 0;
    const normalizedYaw = rawYaw > 180 ? rawYaw - 360 : rawYaw;
    const adjustedYaw =
      facing === CameraType.front ? -normalizedYaw : normalizedYaw;

    // Xử lý lên/xuống bằng cách sử dụng rollAngle
    const rollAngle = face.rollAngle ?? 0;
    const normalizedRoll = rollAngle > 180 ? rollAngle - 360 : rollAngle;
    const adjustedRoll =
      facing === CameraType.front ? -normalizedRoll : normalizedRoll;

    // Kiểm tra các hướng nhìn
    const thresholdYaw = 15;
    const thresholdRollUp = 5;
    const thresholdRollDown = 3;

    // Ngưỡng nhìn thẳng - khắt khe hơn để đảm bảo nhìn thẳng vào camera
    const centerThresholdYaw = 8;
    const centerThresholdRoll = 8;

    // Sử dụng let thay vì const để có thể gán lại giá trị
    let isLookingStraight =
      Math.abs(adjustedYaw) < centerThresholdYaw &&
      Math.abs(adjustedRoll) < centerThresholdRoll;
    let isLookingLeft = adjustedYaw > thresholdYaw;
    let isLookingRight = adjustedYaw < -thresholdYaw;
    let isLookingUp = adjustedRoll < -thresholdRollUp;
    let isLookingDown = adjustedRoll > thresholdRollDown;

    // Kiểm tra thêm bằng phương pháp vị trí landmark
    if (
      face.noseBasePosition &&
      face.leftEyePosition &&
      face.rightEyePosition &&
      face.leftMouthPosition &&
      face.rightMouthPosition
    ) {
      // Tính toán các tọa độ và ngưỡng phát hiện
      const avgEyeY = (face.leftEyePosition.y + face.rightEyePosition.y) / 2;
      const avgMouthY =
        (face.leftMouthPosition.y + face.rightMouthPosition.y) / 2;
      const eyeMouthDistance = Math.abs(avgMouthY - avgEyeY);

      const faceCenterY = avgEyeY * 0.4 + avgMouthY * 0.6;
      const noseOffset = face.noseBasePosition.y - faceCenterY;
      const normalizedNoseOffset = noseOffset / eyeMouthDistance;

      const upThreshold = -0.08;
      const downThreshold = 0.04;

      // Kết hợp kết quả
      isLookingUp = isLookingUp || normalizedNoseOffset < upThreshold;
      isLookingDown = isLookingDown || normalizedNoseOffset > downThreshold;
    }

    // Debug info
    setDebugInfo(
      `Yaw: ${adjustedYaw.toFixed(2)}, Roll: ${adjustedRoll.toFixed(2)}, 
     Straight: ${isLookingStraight}, L: ${isLookingLeft}, R: ${isLookingRight}, 
     Up: ${isLookingUp}, Down: ${isLookingDown}, 
     State: ${captureState}, Countdown: ${
        isCountingDown ? countdownValue : "N/A"
      }`
    );

    // Kiểm tra xem người dùng có tiếp tục giữ đúng tư thế trong lúc đếm ngược không
    if (isCountingDown) {
      let shouldCancelCountdown = false;

      // Kiểm tra tùy thuộc vào trạng thái hiện tại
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

      // Nếu cần hủy đếm ngược
      if (shouldCancelCountdown) {
        if (countdownTimerRef.current) {
          clearInterval(countdownTimerRef.current);
          countdownTimerRef.current = null;
        }
        setIsCountingDown(false);
        setCountdownValue(3);
        return; // Thoát sớm để không xử lý phần còn lại
      }

      // Nếu vẫn đang đếm ngược và hợp lệ, không làm gì thêm
      return;
    }

    // Xử lý trạng thái chụp (chỉ khi không đang đếm ngược)
    let newCaptureState = captureState;

    // Xử lý trạng thái mới khi người dùng đủ ổn định ở trạng thái trước đó
    if (captureState === "start") {
      newCaptureState = "center";
    } else if (
      captureState === "center" &&
      isLookingStraight &&
      !stateStabilized
    ) {
      startCountdown(); // Bắt đầu đếm ngược cho nhìn thẳng
    } else if (captureState === "center" && stateStabilized) {
      newCaptureState = "left";
      setStateStabilized(false);
    } else if (captureState === "left" && isLookingLeft && !stateStabilized) {
      startCountdown(); // Bắt đầu đếm ngược cho nhìn trái
    } else if (captureState === "left" && stateStabilized) {
      newCaptureState = "right";
      setStateStabilized(false);
    } else if (captureState === "right" && isLookingRight && !stateStabilized) {
      startCountdown(); // Bắt đầu đếm ngược cho nhìn phải
    } else if (captureState === "right" && stateStabilized) {
      newCaptureState = "up";
      setStateStabilized(false);
    } else if (captureState === "up" && isLookingUp && !stateStabilized) {
      startCountdown(); // Bắt đầu đếm ngược cho nhìn lên
    } else if (captureState === "up" && stateStabilized) {
      newCaptureState = "down";
      setStateStabilized(false);
    } else if (captureState === "down" && isLookingDown && !stateStabilized) {
      startCountdown(); // Bắt đầu đếm ngược cho nhìn xuống
    } else if (captureState === "down" && stateStabilized) {
      newCaptureState = "complete";
      setStateStabilized(false);
    }

    // Cập nhật trạng thái nếu có thay đổi
    if (newCaptureState !== captureState) {
      setCaptureState(newCaptureState);
    }
  };

  const handleFacesDetected = (event: FaceDetectionResult) => {
    const { faces } = event;
    if (faces && faces.length > 0) {
      // Type assertion with additional safety
      const faceData = faces[0] as unknown as FaceData;

      // Only update and process if we have a valid face with bounds
      if (faceData && faceData.bounds && faceData.bounds.size) {
        setDetectedFace(faceData);

        // Chắc chắn chỉ xử lý khi mặt được phát hiện rõ ràng
        if (captureState !== "complete") {
          checkFaceOrientation(faceData);
        }
      }
    } else {
      setDetectedFace(null);
    }
  };

  // Chụp ảnh
  const takePicture = async () => {
    if (cameraRef.current && !isTakingPicture) {
      setIsTakingPicture(true);
      try {
        const photo = await cameraRef.current.takePictureAsync({
          quality: 0.85,
          base64: true,
        });
        setCaptures((prevCaptures) => [...prevCaptures, photo]);
        console.log("Photo taken:", photo.uri);
        await new Promise((resolve) => setTimeout(resolve, 500));
      } catch (error) {
        console.error("Error taking photo:", error);
      } finally {
        setIsTakingPicture(false);
      }
    }
  };

  // Chụp ảnh thủ công
  const manualCapture = async () => {
    if (cameraRef.current) {
      try {
        const photo = await cameraRef.current.takePictureAsync({
          quality: 0.85,
          base64: true,
        });
        console.log("Manual photo taken:", photo.uri);
      } catch (error) {
        console.error("Error taking manual photo:", error);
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

  // Chuẩn bị style cho mũi tên chuyển động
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

  // Get window dimensions for responsive camera view
  const windowWidth = Dimensions.get("window").width;
  // Calculate aspect ratio (standard is 3:4)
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
          <TouchableOpacity
            onPress={() => router.back()}
            style={styles.backButton}
          >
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
              {/* Camera Frame with Corner Markers */}
              <View style={styles.cameraFrame}>
                {/* Top Left Corner */}
                <View style={styles.cornerTL}>
                  <View style={styles.cornerHorizontal} />
                  <View style={styles.cornerVertical} />
                </View>

                {/* Top Right Corner */}
                <View style={styles.cornerTR}>
                  <View style={styles.cornerHorizontal} />
                  <View style={styles.cornerVertical} />
                </View>

                {/* Bottom Left Corner */}
                <View style={styles.cornerBL}>
                  <View style={styles.cornerHorizontal} />
                  <View style={styles.cornerVertical} />
                </View>

                {/* Bottom Right Corner */}
                <View style={styles.cornerBR}>
                  <View style={styles.cornerHorizontal} />
                  <View style={styles.cornerVertical} />
                </View>

                {/* Arrow indicator for face direction */}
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

              {/* Countdown Overlay */}
              {isCountingDown && countdownOverlayContent()}

              {/* Status text */}
              <Text style={styles.statusText}>{getStatusText()}</Text>

              {/* Debugging text - comment out in production */}
              {__DEV__ && detectedFace && (
                <>
                  {/* Hiển thị các điểm mốc trên khuôn mặt */}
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

                  {/* Hiển thị góc nghiêng và góc quay */}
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

              {/* Progress indicator */}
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

      {/* Bottom Section */}
      <View style={styles.bottomSection}>
        {/* Capture Button */}
        <View style={styles.captureButtonContainer}>
          <TouchableOpacity
            style={styles.captureButton}
            onPress={manualCapture}
            disabled={captureState === "complete"}
          >
            <View style={styles.captureButtonInner} />
          </TouchableOpacity>
        </View>

        {/* Instructions Card */}
        {showGuide && (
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
        )}
      </View>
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
  },
  captureButtonContainer: {
    paddingVertical: 24,
    paddingHorizontal: 16,
    alignItems: "center",
  },
  captureButton: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: "white",
    alignItems: "center",
    justifyContent: "center",
  },
  captureButtonInner: {
    width: 56,
    height: 56,
    borderRadius: 28,
    borderWidth: 2,
    borderColor: "#121212",
  },
  guideCard: {
    marginHorizontal: 16,
    marginBottom: 16,
    backgroundColor: "white",
    borderRadius: 8,
    padding: 16,
  },
  guideHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  guideTitle: {
    fontSize: 18,
    fontWeight: "500",
  },
  guideText: {
    textAlign: "center",
    marginBottom: 8,
  },
  guideSubtext: {
    textAlign: "center",
    fontSize: 14,
    color: "#666",
  },

  countdownOverlay: additionalStyles.countdownOverlay,
  countdownText: additionalStyles.countdownText,
});

const countdownStyles = StyleSheet.create({
  countdownContainer: {
    position: "absolute",
    top: 90, // Đặt ở phía trên, dưới header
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
