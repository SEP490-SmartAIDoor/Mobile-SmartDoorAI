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
  Image,
  Alert,
} from "react-native";
import { useNavigation } from "@react-navigation/native";
import { MaterialIcons } from "@expo/vector-icons";
import { Camera, CameraView } from "expo-camera";
import * as MediaLibrary from "expo-media-library";
import * as FileSystem from "expo-file-system";

const CaptureFace = () => {
  const navigation = useNavigation();
  const [cameraPermission, setCameraPermission] = useState(null);
  const [mediaPermission, setMediaPermission] = useState(null);
  const [showGuide, setShowGuide] = useState(true);
  const cameraRef = useRef();
  const [facing, setFacing] = useState('front');

  // Face capture state - manual capture for SDK 52
  const [captureState, setCaptureState] = useState("center");
  const [captures, setCaptures] = useState([]);
  const [photo, setPhoto] = useState(null);
  
  // Arrow animation
  const arrowOpacity = useRef(new Animated.Value(1)).current;
  const arrowOffset = useRef(new Animated.Value(0)).current;
  
  // Countdown state
  const [countdownValue, setCountdownValue] = useState(3);
  const [isCountingDown, setIsCountingDown] = useState(false);
  const countdownTimerRef = useRef(null);

  // Debug state
  const [debugInfo, setDebugInfo] = useState('');

  // Request camera permissions separately from media permissions
  useEffect(() => {
    (async () => {
      try {
        const { status } = await Camera.requestCameraPermissionsAsync();
        setCameraPermission(status === "granted");
        
        // Request media permissions but handle the case where it might not be available
        try {
          const mediaStatus = await MediaLibrary.requestPermissionsAsync();
          setMediaPermission(mediaStatus.status === "granted");
          setDebugInfo(`Camera: ${status}, Media: ${mediaStatus.status}`);
        } catch (error) {
          console.log("Media permission error:", error);
          setMediaPermission(false);
          setDebugInfo(`Camera: ${status}, Media: Error requesting`);
        }
      } catch (error) {
        console.log("Camera permission error:", error);
        setCameraPermission(false);
        setDebugInfo(`Camera: Error requesting`);
      }
    })();
  }, []);

  // Hide guide card after 5 seconds
  useEffect(() => {
    if (showGuide) {
      const timer = setTimeout(() => {
        setShowGuide(false);
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [showGuide]);

  // Arrow animation
  useEffect(() => {
    // Create blinking animation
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

    // Create movement animation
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
  
  // Update debug info
  useEffect(() => {
    let info = `State: ${captureState}\n`;
    info += `Captures: ${captures.length}\n`;
    info += `Media Permission: ${mediaPermission ? "Granted" : "Not Granted"}\n`;
    if (isCountingDown) info += `Countdown: ${countdownValue}`;
    
    setDebugInfo(info);
  }, [captureState, captures.length, mediaPermission, isCountingDown, countdownValue]);

  // Start countdown and take picture
  const startCountdown = useCallback(() => {
    if (isCountingDown) return;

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
          clearInterval(countdownTimerRef.current);
          takePicture();
          
          // Move to next state after capture
          setTimeout(() => {
            setIsCountingDown(false);
            moveToNextState();
          }, 500);
          
          return 3;
        }
        return prev - 1;
      });
    }, 1000);
  }, [isCountingDown]);
  
  // Helper function to move to next state
  const moveToNextState = () => {
    switch (captureState) {
      case "center":
        setCaptureState("left");
        break;
      case "left":
        setCaptureState("right");
        break;
      case "right":
        setCaptureState("up");
        break;
      case "up":
        setCaptureState("down");
        break;
      case "down":
        setCaptureState("complete");
        // Here you could navigate to a review screen with all captures
        if (captures.length >= 5) {
          Alert.alert(
            "Capture Complete",
            "All face angles have been captured!",
            [
              {
                text: "OK",
                onPress: () => {
                  // Option to navigate to a results screen with the captures
                  // navigation.navigate('CaptureResults', { captures });
                }
              }
            ]
          );
        }
        break;
      default:
        break;
    }
  };

  const countdownOverlayContent = () => (
    <View style={countdownStyles.countdownContainer}>
      <View style={countdownStyles.countdownBox}>
        <Text style={countdownStyles.countdownInstructions}>Keep your face still</Text>
        <Text style={countdownStyles.countdownText}>{countdownValue}</Text>
      </View>
    </View>
  );

  const getStatusText = () => {
    if (isCountingDown) {
      return "Hold still - capturing image";
    }

    switch (captureState) {
      case "center":
        return "Please look STRAIGHT at the camera";
      case "left":
        return "Please look to the LEFT";
      case "right":
        return "Please look to the RIGHT";
      case "up":
        return "Please look UP";
      case "down":
        return "Please look DOWN";
      case "complete":
        return "Complete! Capture finished";
      default:
        return "";
    }
  };

  // Take picture
  const takePicture = async () => {
    if (cameraRef.current) {
      try {
        const photo = await cameraRef.current.takePictureAsync({
          quality: 0.85,
          base64: false, // Set to true if you need base64
        });
        
        // Save the photo URI to our captures array
        setCaptures((prevCaptures) => [...prevCaptures, photo]);
        setPhoto(photo); // Store the most recent photo
        console.log("Photo taken:", photo.uri);
      } catch (error) {
        console.error("Error taking photo:", error);
        Alert.alert("Error", "Failed to take photo");
      }
    }
  };

  // Manually start capture process
  const manualStartCapture = () => {
    if (captureState !== "complete" && !isCountingDown) {
      startCountdown();
    }
  };
  
  // Save the captured photo
  const savePhoto = async () => {
    if (photo && photo.uri) {
      try {
        // Check if we have media library permission
        if (mediaPermission) {
          await MediaLibrary.saveToLibraryAsync(photo.uri);
          Alert.alert("Success", "Photo saved to gallery");
        } else {
          // Alternative approach for Expo Go - save to app directory
          const filename = `face_capture_${Date.now()}.jpg`;
          const newUri = FileSystem.documentDirectory + filename;
          
          await FileSystem.copyAsync({
            from: photo.uri,
            to: newUri
          });
          
          Alert.alert(
            "Photo Saved",
            "Due to Expo Go limitations, the photo was saved to the app's internal storage. Create a development build for full functionality.",
            [{ text: "OK" }]
          );
        }
        
        // Continue with flow
        setPhoto(null);
      } catch (error) {
        console.error("Error saving photo:", error);
        Alert.alert("Error", "Failed to save photo");
      }
    }
  };
  
  // Discard the current photo
  const discardPhoto = () => {
    setPhoto(null);
  };

  // Toggle camera between front and back
  const toggleCamera = () => {
    setFacing(facing === 'front' ? 'back' : 'front');
  };

  if (cameraPermission === null) {
    return (
      <View style={styles.loadingContainer}>
        <Text style={styles.whiteText}>Requesting camera permission...</Text>
      </View>
    );
  }

  if (cameraPermission === false) {
    return (
      <View style={styles.permissionContainer}>
        <Text style={styles.whiteText}>Camera access is required for this feature</Text>
        <TouchableOpacity
          onPress={async () => {
            const { status } = await CameraView.requestCameraPermissionsAsync();
            setCameraPermission(status === "granted");
          }}
          style={styles.permissionButton}
        >
          <Text style={styles.whiteText}>Grant camera permission</Text>
        </TouchableOpacity>
      </View>
    );
  }
  
  // If we have a photo to display
  if (photo) {
    return (
      <View style={styles.imageContainer}>
        <View style={styles.imageHeaderContainer}>
          <TouchableOpacity onPress={discardPhoto} style={styles.backButton}>
            <MaterialIcons name="arrow-back" size={24} color="white" />
          </TouchableOpacity>
          <Text style={styles.imageTitle}>Review Photo</Text>
        </View>
        
        <Image source={{ uri: photo.uri }} style={styles.imagePreview} />
        
        <View style={styles.imageBtnContainer}>
          <TouchableOpacity style={styles.imageBtn} onPress={savePhoto}>
            <MaterialIcons name="check" size={24} color="white" />
            <Text style={styles.btnText}>Save</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.imageBtn, {backgroundColor: '#dc3545'}]} onPress={discardPhoto}>
            <MaterialIcons name="close" size={24} color="white" />
            <Text style={styles.btnText}>Retake</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  // Prepare style for moving arrow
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
            onPress={() => navigation.goBack()}
            style={styles.backButton}
          >
            <MaterialIcons name="arrow-back" size={24} color="white" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Face Capture</Text>
          <TouchableOpacity
            onPress={toggleCamera}
            style={styles.cameraToggle}
          >
            <MaterialIcons name="flip-camera-ios" size={24} color="white" />
          </TouchableOpacity>
        </View>
      </View>

      {/* Camera View with Overlay */}
      <View style={styles.cameraContainer}>
        <CameraView
          ref={cameraRef}
          style={[styles.camera, { height: cameraHeight, width: cameraWidth }]}
          facing={facing}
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
                {captureState !== "complete" && (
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
              
              {/* Debug info */}
              {__DEV__ && (
                <Text style={styles.debugText}>{debugInfo}</Text>
              )}

              {/* Progress indicator */}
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
                    (captureState === "down" || captureState === "complete") &&
                      styles.progressBarFull,
                  ]}
                />
              </View>
            </View>
          </View>
        </CameraView>
      </View>

      {/* Bottom Section */}
      <View style={styles.bottomSection}>
        {/* Capture Button */}
        <View style={styles.captureButtonContainer}>
          <TouchableOpacity
            style={[
              styles.captureButton,
              captureState === "complete" && styles.captureButtonDisabled
            ]}
            onPress={manualStartCapture}
            disabled={captureState === "complete" || isCountingDown}
          >
            <View style={styles.captureButtonInner} />
          </TouchableOpacity>
        </View>

        {/* Instructions Card */}
        {showGuide && (
          <View style={styles.guideCard}>
            <View style={styles.guideHeader}>
              <Text style={styles.guideTitle}>Capture Instructions</Text>
              <TouchableOpacity onPress={() => setShowGuide(false)}>
                <MaterialIcons name="close" size={24} color="black" />
              </TouchableOpacity>
            </View>
            <View>
              <Text style={styles.guideText}>
                Follow the instructions to capture your face
              </Text>
              <Text style={styles.guideSubtext}>
                Please look in the direction of the arrow and tap the button to capture
              </Text>
            </View>
          </View>
        )}
        
        {!mediaPermission && !showGuide && (
          <View style={styles.mediaPermissionWarning}>
            <MaterialIcons name="info" size={20} color="#ffcc00" />
            <Text style={styles.mediaPermissionText}>
              Limited gallery access in Expo Go. For full functionality, create a development build.
            </Text>
          </View>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#121212",
  },
  loadingContainer: {
    flex: 1,
    backgroundColor: "#121212",
    justifyContent: "center",
    alignItems: "center",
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
    textAlign: "center",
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
    flex: 1,
  },
  cameraToggle: {
    padding: 8,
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
    padding: 4,
    backgroundColor: "rgba(0,0,0,0.6)",
    width: "80%",
    borderRadius: 4,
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
    paddingBottom: Platform.OS === 'ios' ? 40 : 16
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
  captureButtonDisabled: {
    backgroundColor: "#666",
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
  
  // Media permission warning
  mediaPermissionWarning: {
    marginHorizontal: 16,
    marginBottom: 16,
    padding: 10,
    backgroundColor: "rgba(255, 204, 0, 0.2)",
    borderRadius: 6,
    flexDirection: "row",
    alignItems: "center",
  },
  mediaPermissionText: {
    color: "#ffcc00",
    fontSize: 12,
    marginLeft: 8,
    flex: 1,
  },
  
  // Image preview styles
  imageContainer: {
    flex: 1,
    backgroundColor: "#000",
  },
  imageHeaderContainer: {
    flexDirection: "row",
    alignItems: "center",
    height: 64,
    paddingHorizontal: 16,
    backgroundColor: "#121212",
  },
  imageTitle: {
    color: "white",
    fontSize: 20,
    marginLeft: 8,
    fontWeight: "500",
  },
  imagePreview: {
    flex: 1,
    resizeMode: "contain",
  },
  imageBtnContainer: {
    flexDirection: "row",
    justifyContent: "space-around",
    padding: 20,
    backgroundColor: "#121212",
  },
  imageBtn: {
    alignItems: "center",
    justifyContent: "center",
    padding: 15,
    borderRadius: 8,
    backgroundColor: "#28a745",
    width: 100,
  },
  btnText: {
    color: "white",
    marginTop: 5,
    fontWeight: "bold",
  }
});

const countdownStyles = StyleSheet.create({
  countdownContainer: {
    position: "absolute",
    top: 90, // Position at the top, below header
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

export default CaptureFace;