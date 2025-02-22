import React, { useState, useRef } from 'react';
import { View, Text, TouchableOpacity, Platform, StatusBar, StyleSheet } from 'react-native';
import { CameraView, CameraType, useCameraPermissions } from 'expo-camera';
import { useRouter } from 'expo-router';
import { MaterialIcons } from '@expo/vector-icons';

const Captureface = () => {
  const router = useRouter();
  const [permissionResponse, requestPermission] = useCameraPermissions();
  const [facing] = useState('front');
  const [showGuide, setShowGuide] = useState(true);
  const cameraRef = useRef(null);

  if (!permissionResponse) {
    return <View />;
  }

  if (!permissionResponse.granted) {
    return (
      <View className="flex-1 bg-primary justify-center items-center">
        <Text className="text-white text-lg">Không có quyền truy cập camera</Text>
        <TouchableOpacity 
          onPress={requestPermission}
          className="mt-4 bg-blue-500 px-6 py-3 rounded-lg"
        >
          <Text className="text-white">Cấp quyền camera</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View 
      className="flex-1 bg-primary"
      style={{
        paddingTop: Platform.OS === 'android' ? StatusBar.currentHeight : 0,
      }}
    >
      {/* Header */}
      <View className="z-10 bg-primary">
        <View className="flex-row items-center h-16 px-4 border-b border-gray-700">
          <TouchableOpacity onPress={() => router.back()} className="p-2">
            <MaterialIcons name="arrow-back" size={24} color="white" />
          </TouchableOpacity>
          <Text className="text-white text-xl ml-2 font-medium">
            Chụp ảnh khuôn mặt
          </Text>
        </View>
      </View>

      {/* Camera View with Overlay */}
      <View className="flex-1 bg-black">
        <CameraView
          ref={cameraRef}
          style={styles.camera}
          facing={facing}
        >
          <View style={styles.overlay}>
            <View className="flex-1 items-center justify-center">
              {/* Camera Frame with Corner Markers */}
              <View className="w-64 h-96 relative">
                {/* Top Left Corner */}
                <View className="absolute top-0 left-0 w-8 h-8">
                  <View className="absolute top-0 left-0 w-2 h-8 bg-white" />
                  <View className="absolute top-0 left-0 h-2 w-8 bg-white" />
                </View>
                
                {/* Top Right Corner */}
                <View className="absolute top-0 right-0 w-8 h-8">
                  <View className="absolute top-0 right-0 w-2 h-8 bg-white" />
                  <View className="absolute top-0 right-0 h-2 w-8 bg-white" />
                </View>
                
                {/* Bottom Left Corner */}
                <View className="absolute bottom-0 left-0 w-8 h-8">
                  <View className="absolute bottom-0 left-0 w-2 h-8 bg-white" />
                  <View className="absolute bottom-0 left-0 h-2 w-8 bg-white" />
                </View>
                
                {/* Bottom Right Corner */}
                <View className="absolute bottom-0 right-0 w-8 h-8">
                  <View className="absolute bottom-0 right-0 w-2 h-8 bg-white" />
                  <View className="absolute bottom-0 right-0 h-2 w-8 bg-white" />
                </View>
              </View>
            </View>
          </View>
        </CameraView>
      </View>

      {/* Bottom Section */}
      <View className="bg-primary">
        {/* Capture Button */}
        <View className="py-6 px-4">
          <View className="flex-row justify-center">
            <TouchableOpacity 
              className="w-16 h-16 rounded-full bg-white items-center justify-center"
              onPress={async () => {
                if (cameraRef.current) {
                  try {
                    const photo = await cameraRef.current.takePictureAsync({
                      quality: 1,
                      base64: true
                    });
                    console.log('Photo taken:', photo.uri);
                    // Xử lý ảnh sau khi chụp
                  } catch (error) {
                    console.error('Error taking photo:', error);
                  }
                }
              }}
            >
              <View className="w-14 h-14 rounded-full border-2 border-primary" />
            </TouchableOpacity>
          </View>
        </View>

        {/* Instructions Card */}
        {showGuide && (
          <View className="mx-4 mb-4 bg-white rounded-lg p-4">
            <View className="flex-row justify-between items-center mb-2">
              <Text className="text-lg font-medium">Hướng dẫn chụp ảnh</Text>
              <TouchableOpacity onPress={() => setShowGuide(false)}>
                <MaterialIcons name="close" size={24} color="black" />
              </TouchableOpacity>
            </View>
            <View>
              <Text className="text-center mb-2">
                Đặt khuôn mặt vào trong khung hình
              </Text>
              <Text className="text-center text-sm text-gray-500">
                Giữ điện thoại thẳng và nhìn thẳng vào camera
              </Text>
            </View>
          </View>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  camera: {
    flex: 1,
  },
  overlay: {
    flex: 1,
    backgroundColor: 'transparent',
  }
});

export default Captureface;