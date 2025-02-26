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
  ViewStyle,
  TextStyle,
  ImageStyle
} from "react-native";
import { useRouter } from "expo-router";
import { MaterialIcons } from "@expo/vector-icons";
import { capturesStore } from "../../store/capturesStore";

type ButtonStyle = "default" | "destructive" | "cancel";

interface DialogButton {
  text: string;
  style?: ButtonStyle;
  onPress: () => void;
}

interface CustomDialogProps {
  visible: boolean;
  title: string;
  message: string;
  buttons: DialogButton[];
  onBackdropPress: () => void;
}

interface CapturePhoto {
  uri: string;
  label?: string;
}

const CustomDialog: React.FC<CustomDialogProps> = ({ 
  visible, 
  title, 
  message, 
  buttons, 
  onBackdropPress 
}) => {
  return (
    <Modal
      transparent={true}
      visible={visible}
      animationType="fade"
      onRequestClose={onBackdropPress}
    >
      <TouchableWithoutFeedback onPress={onBackdropPress}>
        <View style={styles.modalOverlay}>
          <TouchableWithoutFeedback>
            <View style={styles.dialogContainer}>
              <View style={styles.dialogHeader}>
                <Text style={styles.dialogTitle}>{title}</Text>
              </View>
              <View style={styles.dialogContent}>
                <Text style={styles.dialogMessage}>{message}</Text>
              </View>
              <View style={styles.dialogFooter}>
                {buttons.map((button, index) => (
                  <TouchableOpacity
                    key={index}
                    style={[
                      styles.dialogButton,
                      button.style === "destructive" && styles.destructiveButton,
                      button.style === "cancel" && styles.cancelButton,
                      index < buttons.length - 1 && styles.buttonWithRightMargin
                    ]}
                    onPress={button.onPress}
                  >
                    <Text
                      style={[
                        styles.dialogButtonText,
                        button.style === "destructive" && styles.destructiveButtonText,
                        button.style === "cancel" && styles.cancelButtonText
                      ]}
                    >
                      {button.text}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>
          </TouchableWithoutFeedback>
        </View>
      </TouchableWithoutFeedback>
    </Modal>
  );
};

// Main component
const PreviewFace: React.FC = () => {
  const router = useRouter();
  const { captures, clearCaptures } = capturesStore();
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [retakeDialogVisible, setRetakeDialogVisible] = useState<boolean>(false);
  const [successDialogVisible, setSuccessDialogVisible] = useState<boolean>(false);
  const [errorDialogVisible, setErrorDialogVisible] = useState<boolean>(false);

  // Kiểm tra nếu không có ảnh, chuyển về trang chụp
  useEffect(() => {
    if (captures.length === 0) {
      router.replace("/capture-face");
    }
  }, [captures, router]);

  // Hàm xử lý khi quay lại chụp ảnh
  const handleRetake = (): void => {
    setRetakeDialogVisible(true);
  };

  const confirmRetake = (): void => {
    clearCaptures();
    router.replace("/(face-register)/captureface");
    setRetakeDialogVisible(false);
  };

  // Hàm xử lý khi gửi yêu cầu đăng ký
  const handleSubmit = async (): Promise<void> => {
    setIsSubmitting(true);
    try {
      // TODO: Thay thế bằng logic gửi ảnh đến server của bạn
      console.log("Gửi yêu cầu đăng ký với", captures.length, "ảnh");
      
      // Giả lập delay call API
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      // Xóa ảnh sau khi gửi thành công
      clearCaptures();
      
      // Hiển thị thông báo thành công
      setSuccessDialogVisible(true);
    } catch (error) {
      setErrorDialogVisible(true);
      console.error("Error submitting registration:", error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleSuccessConfirm = (): void => {
    setSuccessDialogVisible(false);
    router.push("/"); // Chuyển về trang chủ
  };

  // Function để lấy tên hiển thị cho từng loại ảnh
  const getLabelName = (label?: string): string => {
    switch (label) {
      case "center":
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
        return `Ảnh ${captures.findIndex(c => c.uri === captures.find(p => p.label === label)?.uri) + 1}`;
    }
  };

  if (captures.length === 0) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#3B82F6" />
      </View>
    );
  }

  return (
    <View style={[
      styles.container,
      { paddingTop: Platform.OS === "android" ? StatusBar.currentHeight : 0 },
    ]}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerContent}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backButton}>
            <MaterialIcons name="arrow-back" size={24} color="white" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Xác nhận ảnh khuôn mặt</Text>
        </View>
      </View>

      {/* Main Content */}
      <View style={styles.content}>
        <Text style={styles.instructions}>
          Vui lòng kiểm tra lại ảnh khuôn mặt của bạn trước khi gửi yêu cầu đăng ký
        </Text>

        {/* Image Gallery */}
        <ScrollView 
          horizontal 
          style={styles.imagesScrollView}
          contentContainerStyle={styles.imagesContainer}
          showsHorizontalScrollIndicator={false}
        >
          {captures.map((photo: CapturePhoto, index: number) => (
            <View key={index} style={styles.imageWrapper}>
              <Image 
                source={{ uri: photo.uri }} 
                style={styles.capturedImage} 
                resizeMode="cover"
              />
              <Text style={styles.imageLabel}>
                {getLabelName(photo.label)}
              </Text>
            </View>
          ))}
        </ScrollView>

        <View style={styles.infoContainer}>
          <MaterialIcons name="info-outline" size={20} color="#3B82F6" />
          <Text style={styles.infoText}>
            Quá trình đăng ký có thể mất vài phút để xác thực danh tính của bạn
          </Text>
        </View>
      </View>

      {/* Footer Buttons */}
      <View style={styles.footer}>
        <TouchableOpacity 
          style={[styles.button, styles.secondaryButton]}
          onPress={handleRetake}
          disabled={isSubmitting}
        >
          <Text style={styles.secondaryButtonText}>Chụp lại</Text>
        </TouchableOpacity>
        
        <TouchableOpacity 
          style={[styles.button, styles.primaryButton, isSubmitting && styles.disabledButton]}
          onPress={handleSubmit}
          disabled={isSubmitting}
        >
          {isSubmitting ? (
            <ActivityIndicator size="small" color="white" />
          ) : (
            <Text style={styles.primaryButtonText}>Gửi yêu cầu</Text>
          )}
        </TouchableOpacity>
      </View>

      {/* Custom Dialogs */}
      <CustomDialog
        visible={retakeDialogVisible}
        title="Xác nhận chụp lại"
        message="Bạn muốn chụp lại ảnh? Tất cả ảnh đã chụp sẽ bị xóa."
        buttons={[
          {
            text: "Hủy",
            style: "cancel",
            onPress: () => setRetakeDialogVisible(false)
          },
          {
            text: "Chụp lại",
            style: "destructive",
            onPress: confirmRetake
          }
        ]}
        onBackdropPress={() => setRetakeDialogVisible(false)}
      />

      <CustomDialog
        visible={successDialogVisible}
        title="Gửi yêu cầu thành công"
        message="Yêu cầu đăng ký của bạn đã được gửi thành công. Vui lòng chờ xác nhận."
        buttons={[
          {
            text: "OK",
            onPress: handleSuccessConfirm
          }
        ]}
        onBackdropPress={() => setSuccessDialogVisible(false)}
      />

      <CustomDialog
        visible={errorDialogVisible}
        title="Lỗi"
        message="Có lỗi xảy ra khi gửi yêu cầu. Vui lòng thử lại sau."
        buttons={[
          {
            text: "Đóng",
            onPress: () => setErrorDialogVisible(false)
          }
        ]}
        onBackdropPress={() => setErrorDialogVisible(false)}
      />
    </View>
  );
};

// Styles with TypeScript interfaces
interface Styles {
  container: ViewStyle;
  loadingContainer: ViewStyle;
  header: ViewStyle;
  headerContent: ViewStyle;
  backButton: ViewStyle;
  headerTitle: TextStyle;
  content: ViewStyle;
  instructions: TextStyle;
  imagesScrollView: ViewStyle;
  imagesContainer: ViewStyle;
  imageWrapper: ViewStyle;
  capturedImage: ImageStyle;
  imageLabel: TextStyle;
  infoContainer: ViewStyle;
  infoText: TextStyle;
  footer: ViewStyle;
  button: ViewStyle;
  primaryButton: ViewStyle;
  secondaryButton: ViewStyle;
  disabledButton: ViewStyle;
  primaryButtonText: TextStyle;
  secondaryButtonText: TextStyle;
  modalOverlay: ViewStyle;
  dialogContainer: ViewStyle;
  dialogHeader: ViewStyle;
  dialogTitle: TextStyle;
  dialogContent: ViewStyle;
  dialogMessage: TextStyle;
  dialogFooter: ViewStyle;
  dialogButton: ViewStyle;
  destructiveButton: ViewStyle;
  cancelButton: ViewStyle;
  buttonWithRightMargin: ViewStyle;
  dialogButtonText: TextStyle;
  destructiveButtonText: TextStyle;
  cancelButtonText: TextStyle;
}

const styles = StyleSheet.create<Styles>({
  // Original styles
  container: {
    flex: 1,
    backgroundColor: "#121212",
  },
  loadingContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "#121212",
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
  content: {
    flex: 1,
    padding: 16,
  },
  instructions: {
    color: "white",
    fontSize: 16,
    textAlign: "center",
    marginBottom: 24,
    marginTop: 8,
  },
  imagesScrollView: {
    flexGrow: 0,
  },
  imagesContainer: {
    paddingHorizontal: 8,
    paddingVertical: 16,
    alignItems: "center",
  },
  imageWrapper: {
    marginHorizontal: 8,
    alignItems: "center",
    width: 160,
  },
  capturedImage: {
    width: 140,
    height: 180,
    borderRadius: 12,
    borderWidth: 2,
    borderColor: "#3B82F6",
  },
  imageLabel: {
    color: "white",
    marginTop: 12,
    fontSize: 14,
    fontWeight: "500",
  },
  infoContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "rgba(59, 130, 246, 0.1)",
    padding: 16,
    borderRadius: 8,
    marginTop: 24,
  },
  infoText: {
    color: "#E0E0E0",
    fontSize: 14,
    marginLeft: 8,
    flex: 1,
  },
  footer: {
    flexDirection: "row",
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: "#333",
  },
  button: {
    flex: 1,
    height: 48,
    borderRadius: 8,
    justifyContent: "center",
    alignItems: "center",
    marginHorizontal: 8,
  },
  primaryButton: {
    backgroundColor: "#3B82F6",
  },
  secondaryButton: {
    backgroundColor: "transparent",
    borderWidth: 1,
    borderColor: "#3B82F6",
  },
  disabledButton: {
    backgroundColor: "#3B82F6",
    opacity: 0.5,
  },
  primaryButtonText: {
    color: "white",
    fontSize: 16,
    fontWeight: "600",
  },
  secondaryButtonText: {
    color: "#3B82F6",
    fontSize: 16,
    fontWeight: "600",
  },

  // Added Dialog Styles
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0, 0, 0, 0.6)",
    justifyContent: "center",
    alignItems: "center",
  },
  dialogContainer: {
    width: "80%",
    backgroundColor: "#1E1E1E",
    borderRadius: 12,
    overflow: "hidden",
    borderWidth: 1,
    borderColor: "#333",
  },
  dialogHeader: {
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#333",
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
    borderTopColor: "#333",
    padding: 12,
  },
  dialogButton: {
    flex: 1,
    paddingVertical: 12,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 6,
    backgroundColor: "#3B82F6",
  },
  destructiveButton: {
    backgroundColor: "#EF4444",
  },
  cancelButton: {
    backgroundColor: "#333",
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