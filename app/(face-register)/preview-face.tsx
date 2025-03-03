import * as React from "react";
import { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
  ScrollView,
  Platform,
  StatusBar,
  ActivityIndicator,
  Modal,
  TouchableWithoutFeedback,
  SafeAreaView,
  Animated,
} from "react-native";
import { useRouter } from "expo-router";
import { MaterialIcons, Ionicons } from "@expo/vector-icons";
import { capturesStore } from "../../store/capturesStore";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { BASE_URL } from "../../environment/environment.Development.js";
import { useGlobalContext } from "../../context/GlobalProvider";
import { AUTH_KEYS, isTokenExpired, refreshToken } from "lib/auth";

interface User {
  id?: string;
  email?: string;
  name?: string;
  [key: string]: any; // Cho phép các trường khác
}

interface DialogButton {
  text: string;
  style?: "destructive" | "cancel" | "default";
  onPress: () => void;
}

interface CustomDialogProps {
  visible: boolean;
  title: string;
  message: string;
  buttons: DialogButton[];
  onBackdropPress: () => void;
}

interface PhotoData {
  uri: string;
  width: number;
  height: number;
  base64?: string;
  label?: string;
}

const CustomDialog = ({
  visible,
  title,
  message,
  buttons,
  onBackdropPress,
}: CustomDialogProps) => {
  // Animation for the dialog entrance
  const [fadeAnim] = useState(new Animated.Value(0));
  const [scaleAnim] = useState(new Animated.Value(0.9));

  useEffect(() => {
    if (visible) {
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 250,
          useNativeDriver: true,
        }),
        Animated.timing(scaleAnim, {
          toValue: 1,
          duration: 300,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      fadeAnim.setValue(0);
      scaleAnim.setValue(0.9);
    }
  }, [visible]);

  return (
    <Modal
      transparent={true}
      visible={visible}
      animationType="none"
      onRequestClose={onBackdropPress}
    >
      <TouchableWithoutFeedback onPress={onBackdropPress}>
        <Animated.View style={[styles.modalOverlay, { opacity: fadeAnim }]}>
          <TouchableWithoutFeedback>
            <Animated.View
              style={[
                styles.dialogContainer,
                { transform: [{ scale: scaleAnim }] },
              ]}
            >
              <View style={styles.dialogHeader}>
                <Text style={styles.dialogTitle}>{title}</Text>
              </View>
              <View style={styles.dialogContent}>
                <Text style={styles.dialogMessage}>{message}</Text>
              </View>
              <View style={styles.dialogFooter}>
                {buttons.map((button: DialogButton, index: number) => (
                  <TouchableOpacity
                    key={index}
                    style={[
                      styles.dialogButton,
                      button.style === "destructive" &&
                        styles.destructiveButton,
                      button.style === "cancel" && styles.cancelButton,
                      index < buttons.length - 1 &&
                        styles.buttonWithRightMargin,
                    ]}
                    onPress={button.onPress}
                  >
                    <Text
                      style={[
                        styles.dialogButtonText,
                        button.style === "destructive" &&
                          styles.destructiveButtonText,
                        button.style === "cancel" && styles.cancelButtonText,
                      ]}
                    >
                      {button.text}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </Animated.View>
          </TouchableWithoutFeedback>
        </Animated.View>
      </TouchableWithoutFeedback>
    </Modal>
  );
};

const PreviewFace = () => {
  const router = useRouter();
  const { captures, clearCaptures } = capturesStore();
  // TypeScript cast user từ context
  const { user } = useGlobalContext() as { user: User | null };
  
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [retakeDialogVisible, setRetakeDialogVisible] = useState(false);
  const [successDialogVisible, setSuccessDialogVisible] = useState(false);
  const [errorDialogVisible, setErrorDialogVisible] = useState(false);
  const [errorMessage, setErrorMessage] = useState("Có lỗi xảy ra khi gửi yêu cầu. Vui lòng thử lại sau.");

  // Proper type for selectedImageIndex state
  const [selectedImageIndex, setSelectedImageIndex] = useState<number | null>(
    null
  );

  // Animation values for image card entrance
  const fadeAnim = React.useRef(new Animated.Value(0)).current;
  const slideAnim = React.useRef(new Animated.Value(50)).current;

  // Check if there are no images, redirect to capture page
  useEffect(() => {
    if (captures.length === 0) {
      router.replace("/(face-register)/capture-face");
    } else {
      // Animate the entrance of the components
      Animated.parallel([
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: 500,
          useNativeDriver: true,
        }),
        Animated.timing(slideAnim, {
          toValue: 0,
          duration: 600,
          useNativeDriver: true,
        }),
      ]).start();
    }
  }, [captures, router]);

  // Hàm upload ảnh trực tiếp đến API sử dụng user từ context
  const uploadFaceImagesToAPI = async () => {
    try {
      if (!user || !user.id) {
        throw new Error("Không thể xác định thông tin người dùng");
      }

      const tokenExpired = await isTokenExpired();
      if (tokenExpired) {
        await refreshToken();
      }

      const token = await AsyncStorage.getItem(AUTH_KEYS.ACCESS_TOKEN);
      if (!token) {
        throw new Error("Không tìm thấy token xác thực");
      }

      const formData = new FormData();
      
      captures.forEach((photo, index) => {
        const uriParts = photo.uri.split('.');
        const fileType = uriParts[uriParts.length - 1];
        
        formData.append('FaceImages', {
          uri: photo.uri,
          name: `face_${photo.label || index}.${fileType}`,
          type: `image/${fileType}`,
        } as any);
      });

      // Log thông tin upload
      console.log(`Đang tải lên ${captures.length} ảnh khuôn mặt cho người dùng ID: ${user.id}`);
      
      // Gọi API upload
      const url = `${BASE_URL}/api/employee-faces/${user.id}/upload`;
      console.log("URL API:", url);
      
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'multipart/form-data',
          Authorization: `Bearer ${token}`
        },
        body: formData
      });

      const responseData = await response.json();
      
      if (!response.ok) {
        throw new Error(responseData.message || "Tải lên ảnh khuôn mặt thất bại");
      }
      
      return responseData;
    } catch (error) {
      console.error("Lỗi khi tải lên ảnh:", error);
      throw error;
    }
  };

  // Handle retake action
  const handleRetake = () => {
    setRetakeDialogVisible(true);
  };

  const confirmRetake = () => {
    clearCaptures();
    router.replace("/(face-register)/capture-face");
    setRetakeDialogVisible(false);
  };

  const handleSubmit = async () => {
    setIsSubmitting(true);
    try {
      if (!user) {
        setErrorMessage("Bạn cần đăng nhập để thực hiện thao tác này");
        setErrorDialogVisible(true);
        setIsSubmitting(false);
        return;
      }
  
      // Kiểm tra số lượng ảnh
      if (captures.length < 5) {
        setErrorMessage("Chưa đủ ảnh cho các góc nhìn khác nhau. Vui lòng chụp lại.");
        setErrorDialogVisible(true);
        setIsSubmitting(false);
        return;
      }
  
      // Kiểm tra có đủ các góc chụp không, đồng thời xử lý nhãn "start" như "center"
      const requiredPoses = ["center", "left", "right", "up", "down"];
      const missingPoses = requiredPoses.filter(
        pose => !captures.some(capture => {
          const captureLabel = String(capture.label).toLowerCase();
          // Xử lý trường hợp đặc biệt: "start" là "center"
          if (pose === "center" && captureLabel === "start") {
            return true;
          }
          return captureLabel === pose;
        })
      );
      
      if (missingPoses.length > 0) {
        setErrorMessage(`Thiếu các góc chụp: ${missingPoses.join(", ")}. Vui lòng chụp lại.`);
        setErrorDialogVisible(true);
        setIsSubmitting(false);
        return;
      }
  
      // Upload ảnh
      const response = await uploadFaceImagesToAPI();
      
      // Nếu thành công
      if (response.isSucceed || response.success) {
        // Xóa ảnh đã chụp
        clearCaptures();
        
        // Hiển thị thông báo thành công
        setSuccessDialogVisible(true);
      } else {
        // Hiển thị lỗi
        setErrorMessage(response.message || "Có lỗi xảy ra khi gửi yêu cầu.");
        setErrorDialogVisible(true);
      }
    } catch (error) {
      setErrorMessage(
        error instanceof Error 
          ? error.message 
          : "Có lỗi xảy ra khi gửi yêu cầu. Vui lòng thử lại sau."
      );
      setErrorDialogVisible(true);
      console.error("Error submitting registration:", error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSuccessConfirm = () => {
    setSuccessDialogVisible(false);
    router.push("/"); // Navigate to home screen
  };

  type PhotoLabel = "center" | "left" | "right" | "up" | "down" | string;

  const getLabelName = (label: PhotoLabel | undefined): string => {
    if (!label) return "Ảnh không xác định";
  
    const labelStr = String(label).toLowerCase();
  
    switch (labelStr) {
      case "center":
        return "Nhìn thẳng";
      case "start":
        return "Nhìn thẳng";
      case "left":
        return "Nhìn trái";
      case "right":
        return "Nhìn phải";
      case "up":
        return "Nhìn lên";
      case "down":
        return "Nhìn xuống";
      default:
        // Log để debug
        console.log(`Nhãn không xác định: ${labelStr}`);
        return `Ảnh ${
          captures.findIndex(
            (c) => c.uri === captures.find((p) => String(p.label).toLowerCase() === labelStr)?.uri
          ) + 1
        }`;
    }
  };

  // Handle image tap to show larger preview
  const handleImageTap = (index: number) => {
    setSelectedImageIndex(index);
  };

  if (captures.length === 0) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#e63946" />
      </View>
    );
  }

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
          <TouchableOpacity
            onPress={() => router.back()}
            style={styles.backButton}
          >
            <MaterialIcons name="arrow-back" size={24} color="white" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Xác nhận ảnh xác thực</Text>
        </View>
      </View>

      {/* Main Content */}
      <Animated.View
        style={[
          styles.content,
          {
            opacity: fadeAnim,
            transform: [{ translateY: slideAnim }],
          },
        ]}
      >
        <View style={styles.instructionsContainer}>
          <Text style={styles.instructions}>
            Kiểm tra lại ảnh khuôn mặt của bạn trước khi gửi yêu cầu
          </Text>
          <View style={styles.captureStatusContainer}>
            <Ionicons name="checkmark-circle" size={20} color="#4CAF50" />
            <Text style={styles.captureStatusText}>
              Đã chụp đầy đủ {captures.length}/5 ảnh
            </Text>
          </View>
        </View>

        {/* Image Gallery */}
        <ScrollView
          horizontal
          style={styles.imagesScrollView}
          contentContainerStyle={styles.imagesContainer}
          showsHorizontalScrollIndicator={false}
        >
          {captures.map((photo, index) => (
            <TouchableOpacity
              key={index}
              style={styles.imageWrapper}
              onPress={() => handleImageTap(index)}
              activeOpacity={0.8}
            >
              <Image
                source={{ uri: photo.uri }}
                style={styles.capturedImage}
                resizeMode="cover"
              />
              <View style={styles.imageLabelContainer}>
                <Text style={styles.imageLabel}>
                  {getLabelName(photo.label)}
                </Text>
              </View>
            </TouchableOpacity>
          ))}
        </ScrollView>

        <View style={styles.infoContainer}>
          <Ionicons
            name="information-circle-outline"
            size={22}
            color="#e63946"
          />
          <Text style={styles.infoText}>
            Quá trình đăng ký có thể mất vài phút để xác thực danh tính của bạn
          </Text>
        </View>
      </Animated.View>

      {/* Footer Buttons */}
      <View style={styles.footer}>
        <TouchableOpacity
          style={[styles.button, styles.secondaryButton]}
          onPress={handleRetake}
          disabled={isSubmitting}
        >
          <Ionicons
            name="camera-outline"
            size={20}
            color="#e63946"
            style={styles.buttonIcon}
          />
          <Text style={styles.secondaryButtonText}>Chụp lại</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.button,
            styles.primaryButton,
            isSubmitting && styles.disabledButton,
          ]}
          onPress={handleSubmit}
          disabled={isSubmitting}
        >
          {isSubmitting ? (
            <ActivityIndicator size="small" color="white" />
          ) : (
            <>
              <Ionicons
                name="send-outline"
                size={20}
                color="white"
                style={styles.buttonIcon}
              />
              <Text style={styles.primaryButtonText}>Gửi yêu cầu</Text>
            </>
          )}
        </TouchableOpacity>
      </View>

      {/* Full Screen Image Preview */}
      <Modal
        visible={selectedImageIndex !== null}
        transparent={true}
        animationType="fade"
      >
        <View style={styles.fullScreenPreview}>
          <TouchableOpacity
            style={styles.closePreviewButton}
            onPress={() => setSelectedImageIndex(null)}
          >
            <Ionicons name="close-circle" size={36} color="white" />
          </TouchableOpacity>

          {selectedImageIndex !== null && (
            <Image
              source={{ uri: captures[selectedImageIndex].uri }}
              style={styles.fullScreenImage}
              resizeMode="contain"
            />
          )}

          <View style={styles.previewInfo}>
            <Text style={styles.previewInfoText}>
              {selectedImageIndex !== null &&
                getLabelName(captures[selectedImageIndex].label)}
            </Text>
          </View>
        </View>
      </Modal>

      {/* Custom Dialogs */}
      <CustomDialog
        visible={retakeDialogVisible}
        title="Xác nhận chụp lại"
        message="Bạn muốn chụp lại ảnh? Tất cả ảnh đã chụp sẽ bị xóa."
        buttons={[
          {
            text: "Hủy",
            style: "cancel",
            onPress: () => setRetakeDialogVisible(false),
          },
          {
            text: "Chụp lại",
            style: "destructive",
            onPress: confirmRetake,
          },
        ]}
        onBackdropPress={() => setRetakeDialogVisible(false)}
      />

      <CustomDialog
        visible={successDialogVisible}
        title="Gửi yêu cầu thành công"
        message="Yêu cầu đăng ký khuôn mặt của bạn đã được gửi thành công. Chúng tôi sẽ thông báo cho bạn khi xác thực hoàn tất."
        buttons={[
          {
            text: "Đã hiểu",
            onPress: handleSuccessConfirm,
          },
        ]}
        onBackdropPress={() => setSuccessDialogVisible(false)}
      />

      <CustomDialog
        visible={errorDialogVisible}
        title="Lỗi"
        message={errorMessage}
        buttons={[
          {
            text: "Đóng",
            onPress: () => setErrorDialogVisible(false),
          },
        ]}
        onBackdropPress={() => setErrorDialogVisible(false)}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#0a0a0a",
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#0a0a0a",
  },
  header: {
    backgroundColor: "#121212",
    zIndex: 10,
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
  content: {
    flex: 1,
    padding: 16,
  },
  instructionsContainer: {
    marginBottom: 16,
    marginTop: 8,
    alignItems: "center",
  },
  instructions: {
    color: "white",
    fontSize: 16,
    textAlign: "center",
    marginBottom: 12,
  },
  captureStatusContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(76, 175, 80, 0.1)",
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  captureStatusText: {
    color: "#A5D6A7",
    fontSize: 14,
    marginLeft: 6,
    fontWeight: "500",
  },
  imagesScrollView: {
    flexGrow: 0,
  },
  imagesContainer: {
    paddingVertical: 16,
    alignItems: "center",
  },
  imageWrapper: {
    marginHorizontal: 8,
    alignItems: "center",
    width: 160,
    backgroundColor: "#1A1A1A",
    borderRadius: 16,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "#333333",
    elevation: 4,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 3,
  },
  capturedImage: {
    width: 160,
    height: 200,
  },
  imageLabelContainer: {
    width: "100%",
    backgroundColor: "#1A1A1A",
    paddingVertical: 10,
    alignItems: "center",
  },
  imageLabel: {
    color: "white",
    fontSize: 14,
    fontWeight: "500",
  },
  infoContainer: {
    flexDirection: "row",
    alignItems: "flex-start",
    backgroundColor: "rgba(230, 57, 70, 0.1)",
    padding: 16,
    borderRadius: 12,
    marginTop: 24,
    borderWidth: 1,
    borderColor: "rgba(230, 57, 70, 0.2)",
  },
  infoText: {
    color: "#E0E0E0",
    fontSize: 14,
    marginLeft: 10,
    flex: 1,
    lineHeight: 20,
  },
  footer: {
    flexDirection: "row",
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: "#333333",
    backgroundColor: "#121212",
  },
  button: {
    flex: 1,
    height: 48,
    borderRadius: 12,
    justifyContent: "center",
    alignItems: "center",
    marginHorizontal: 8,
    flexDirection: "row",
  },
  buttonIcon: {
    marginRight: 8,
  },
  primaryButton: {
    backgroundColor: "#e63946",
  },
  secondaryButton: {
    backgroundColor: "rgba(230, 57, 70, 0.1)",
    borderWidth: 1,
    borderColor: "#e63946",
  },
  disabledButton: {
    backgroundColor: "#e63946",
    opacity: 0.5,
  },
  primaryButtonText: {
    color: "white",
    fontSize: 16,
    fontWeight: "600",
  },
  secondaryButtonText: {
    color: "#e63946",
    fontSize: 16,
    fontWeight: "600",
  },

  // Full Screen Preview styles
  fullScreenPreview: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.95)",
    justifyContent: "center",
    alignItems: "center",
  },
  closePreviewButton: {
    position: "absolute",
    top: Platform.OS === "ios" ? 50 : 30,
    right: 20,
    zIndex: 100,
  },
  fullScreenImage: {
    width: "90%",
    height: "70%",
    borderRadius: 12,
  },
  previewInfo: {
    position: "absolute",
    bottom: 80,
    paddingVertical: 8,
    paddingHorizontal: 16,
    backgroundColor: "rgba(10, 10, 10, 0.7)",
    borderRadius: 20,
  },
  previewInfoText: {
    color: "white",
    fontSize: 16,
    fontWeight: "500",
  },

  // Modal Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.7)",
    justifyContent: "center",
    alignItems: "center",
  },
  dialogContainer: {
    width: "80%",
    backgroundColor: "#1A1A1A",
    borderRadius: 16,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "#333333",
  },
  dialogHeader: {
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#333333",
    backgroundColor: "#0a0a0a",
  },
  dialogTitle: {
    color: "white",
    fontSize: 18,
    fontWeight: "600",
    textAlign: "center",
  },
  dialogContent: {
    padding: 16,
  },
  dialogMessage: {
    color: "#E0E0E0",
    fontSize: 16,
    textAlign: "center",
    lineHeight: 24,
  },
  dialogFooter: {
    flexDirection: "row",
    borderTopWidth: 1,
    borderTopColor: "#333333",
    padding: 12,
  },
  dialogButton: {
    flex: 1,
    paddingVertical: 12,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 8,
    backgroundColor: "#e63946",
  },
  destructiveButton: {
    backgroundColor: "#e63946",
  },
  cancelButton: {
    backgroundColor: "#333333",
  },
  buttonWithRightMargin: {
    marginRight: 8,
  },
  dialogButtonText: {
    color: "white",
    fontSize: 16,
    fontWeight: "500",
  },
  destructiveButtonText: {
    color: "white",
  },
  cancelButtonText: {
    color: "#E0E0E0",
  },
});

export default PreviewFace;