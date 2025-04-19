import api from "./api";

export const getEmployeeSchedules = async (startDate, endDate) => {
  try {
    // Format dates to ISO string
    const formattedStartDate = startDate.toISOString();
    const formattedEndDate = endDate.toISOString();

    const url = `/api/employee-schedules?startDate=${formattedStartDate}&endDate=${formattedEndDate}`;
    const response = await api.get(url);

    if (response && response.success) {
      return response.data;
    } else {
      throw new Error(response.message || "Không thể lấy lịch làm việc");
    }
  } catch (error) {
    console.error("Error fetching employee schedules:", error);
    throw error;
  }
};

export const getEmployeeScheduleById = async (scheduleId) => {
  try {
    const response = await api.get(`/api/employee-schedules/${scheduleId}`);

    if (response && response.success) {
      return response.data;
    } else {
      throw new Error(
        response.message || "Không thể lấy chi tiết lịch làm việc"
      );
    }
  } catch (error) {
    console.error("Error fetching employee schedule details:", error);
    throw error;
  }
};

export const createOvertimeRequest = async (requestData) => {
  try {
    const response = await api.post('/api/employee-schedules/overtime-requests', requestData);
    
    if (response) {
      return response;
    } else {
      throw new Error('Không nhận được phản hồi hợp lệ từ máy chủ');
    }
  } catch (error) {
    console.error('Error creating overtime request:', error);
    
    // Handle API error response if available
    if (error.response && error.response.data) {
      return error.response.data;
    }
    
    throw error;
  }
};