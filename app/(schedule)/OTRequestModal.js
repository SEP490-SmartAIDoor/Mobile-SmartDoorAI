import React, { useState } from 'react';
import { 
  View, 
  Text, 
  Modal, 
  StyleSheet, 
  TouchableOpacity, 
  TextInput,
  ActivityIndicator,
  Alert
} from 'react-native';
import { format, parseISO } from 'date-fns';
import { viVN } from 'date-fns/locale';

// Import API function
import { createOvertimeRequest } from '../../lib/employee-schedule-api';

const OTRequestModal = ({ visible, onClose, selectedDate, onSuccess, userId }) => {
  const [reason, setReason] = useState('');
  const [duration, setDuration] = useState('01:00:00'); // Default 1 hour
  const [loading, setLoading] = useState(false);
  
  const durationOptions = [
    { label: '1 giờ', value: '01:00:00' },
    { label: '1.5 giờ', value: '01:30:00' },
    { label: '2 giờ', value: '02:00:00' },
    { label: '2.5 giờ', value: '02:30:00' },
    { label: '3 giờ', value: '03:00:00' },
    { label: '3.5 giờ', value: '03:30:00' },
    { label: '4 giờ', value: '04:00:00' },
  ];

  const formatSelectedDate = () => {
    try {
      const date = typeof selectedDate === 'string' 
        ? parseISO(selectedDate) 
        : selectedDate;
      
      return format(date, 'EEEE, dd/MM/yyyy', { locale: viVN });
    } catch (error) {
      console.error('Error formatting date:', error);
      return 'Không xác định';
    }
  };

  const handleDurationSelect = () => {
    Alert.alert(
      "Chọn thời lượng",
      "Vui lòng chọn thời lượng làm thêm giờ",
      durationOptions.map(option => ({
        text: option.label,
        onPress: () => setDuration(option.value)
      })),
      { cancelable: true }
    );
  };

  const getCurrentDurationLabel = () => {
    const option = durationOptions.find(opt => opt.value === duration);
    return option ? option.label : '1 giờ';
  };

  const handleSubmit = async () => {
    if (!reason.trim()) {
      Alert.alert('Lỗi', 'Vui lòng nhập lý do làm thêm giờ');
      return;
    }

    if (!userId) {
      Alert.alert('Lỗi', 'Không tìm thấy thông tin người dùng');
      return;
    }

    setLoading(true);
    
    try {
      const requestData = {
        employeeId: userId,
        date: selectedDate,
        duration: duration,
        reason: reason.trim()
      };
      
      const response = await createOvertimeRequest(requestData);
      
      if (response && response.success) {
        Alert.alert(
          'Thành công', 
          'Đã gửi yêu cầu làm thêm giờ thành công',
          [{ text: 'OK', onPress: () => {
            setReason('');
            setDuration('01:00:00');
            if (onSuccess) onSuccess();
            onClose();
          }}]
        );
      } else {
        Alert.alert('Lỗi', response.message || 'Không thể gửi yêu cầu làm thêm giờ');
      }
    } catch (error) {
      console.error('Error submitting OT request:', error);
      Alert.alert(
        'Lỗi', 
        error || 'Đã xảy ra lỗi khi gửi yêu cầu',
      );
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = () => {
    setReason('');
    setDuration('01:00:00');
    onClose();
  };

  return (
    <Modal
      visible={visible}
      transparent={true}
      animationType="slide"
      onRequestClose={handleCancel}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>Đăng ký làm thêm giờ</Text>
            <TouchableOpacity style={styles.closeButton} onPress={handleCancel}>
              <Text style={styles.closeButtonText}>×</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.modalBody}>
            <View style={styles.formGroup}>
              <Text style={styles.label}>Ngày đăng ký:</Text>
              <Text style={styles.dateValue}>{formatSelectedDate()}</Text>
            </View>

            <View style={styles.formGroup}>
              <Text style={styles.label}>Thời lượng:</Text>
              <TouchableOpacity 
                style={styles.pickerButton}
                onPress={handleDurationSelect}
              >
                <Text style={styles.pickerButtonText}>
                  {getCurrentDurationLabel()}
                </Text>
                <Text style={styles.pickerIcon}>▼</Text>
              </TouchableOpacity>
            </View>

            <View style={styles.formGroup}>
              <Text style={styles.label}>Lý do:</Text>
              <TextInput
                style={styles.input}
                placeholder="Nhập lý do làm thêm giờ..."
                placeholderTextColor="#aaaaaa"
                value={reason}
                onChangeText={setReason}
                multiline={true}
                numberOfLines={3}
              />
            </View>

            {/* Thêm phần hướng dẫn */}
            <View style={styles.infoContainer}>
              <Text style={styles.infoIcon}>ℹ️</Text>
              <Text style={styles.infoText}>
                Yêu cầu này sẽ được gửi tới Quản lý công ty bạn, vui lòng chờ duyệt và chú ý tới Email của bạn để xem kết quả
              </Text>
            </View>

            <View style={styles.buttonGroup}>
              <TouchableOpacity 
                style={styles.cancelButton} 
                onPress={handleCancel}
                disabled={loading}
              >
                <Text style={styles.cancelButtonText}>Hủy bỏ</Text>
              </TouchableOpacity>
              
              <TouchableOpacity 
                style={styles.submitButton} 
                onPress={handleSubmit}
                disabled={loading}
              >
                {loading ? (
                  <ActivityIndicator size="small" color="#ffffff" />
                ) : (
                  <Text style={styles.submitButtonText}>Gửi yêu cầu</Text>
                )}
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#1a1a1a',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    minHeight: '60%',
    maxHeight: '80%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#333333',
  },
  modalTitle: {
    color: 'white',
    fontFamily: 'Poppins-Bold',
    fontSize: 18,
  },
  closeButton: {
    width: 30,
    height: 30,
    justifyContent: 'center',
    alignItems: 'center',
  },
  closeButtonText: {
    color: 'white',
    fontSize: 24,
  },
  modalBody: {
    padding: 16,
  },
  formGroup: {
    marginBottom: 20,
  },
  label: {
    color: '#aaaaaa',
    fontFamily: 'Poppins-Medium',
    fontSize: 14,
    marginBottom: 8,
  },
  dateValue: {
    color: 'white',
    fontFamily: 'Poppins-Regular',
    fontSize: 16,
    textTransform: 'capitalize',
  },
  pickerButton: {
    backgroundColor: '#252525',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#333333',
    paddingVertical: 12,
    paddingHorizontal: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  pickerButtonText: {
    color: 'white',
    fontFamily: 'Poppins-Regular',
    fontSize: 16,
  },
  pickerIcon: {
    color: '#aaaaaa',
    fontSize: 12,
  },
  input: {
    backgroundColor: '#252525',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#333333',
    color: 'white',
    fontFamily: 'Poppins-Regular',
    fontSize: 16,
    padding: 12,
    textAlignVertical: 'top',
    minHeight: 100,
  },
  buttonGroup: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 20,
  },
  cancelButton: {
    backgroundColor: '#333333',
    borderRadius: 8,
    paddingVertical: 12,
    paddingHorizontal: 20,
    flex: 1,
    marginRight: 10,
    alignItems: 'center',
  },
  cancelButtonText: {
    color: 'white',
    fontFamily: 'Poppins-Medium',
    fontSize: 16,
  },
  submitButton: {
    backgroundColor: '#e63946',
    borderRadius: 8,
    paddingVertical: 12,
    paddingHorizontal: 20,
    flex: 1,
    marginLeft: 10,
    alignItems: 'center',
  },
  submitButtonText: {
    color: 'white',
    fontFamily: 'Poppins-Medium',
    fontSize: 16,
  },
  infoContainer: {
    backgroundColor: 'rgba(33, 150, 243, 0.1)',
    borderRadius: 8,
    padding: 12,
    flexDirection: 'row',
    borderWidth: 1,
    borderColor: 'rgba(33, 150, 243, 0.3)',
    marginBottom: 20,
  },
  infoIcon: {
    marginRight: 8,
    fontSize: 16,
  },
  infoText: {
    color: '#e0e0e0',
    fontFamily: 'Poppins-Regular',
    fontSize: 13,
    flex: 1,
    lineHeight: 18,
  },
});

export default OTRequestModal;