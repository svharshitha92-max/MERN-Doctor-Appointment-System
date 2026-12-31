import React, { useCallback, useEffect, useState } from "react";
import { useDispatch } from "react-redux";
import Layout from "../../components/Layout";
import { showLoading, hideLoading } from "../../redux/alertsSlice";
import toast from "react-hot-toast";
import axios from "../../axiosConfig";
import { Table, Card, Typography, Tag, Button, Space, Avatar, DatePicker, Select, Modal, Input, Radio } from "antd";
import { CheckCircleOutlined, ClockCircleOutlined, UserOutlined, PhoneOutlined, CalendarOutlined, FilterOutlined, ReloadOutlined } from "@ant-design/icons";
import moment from "moment";
import "./DoctorAppointments.css";

const { Title, Text } = Typography;

function DoctorAppointments() {
  const [appointments, setAppointments] = useState([]);
  const [filters, setFilters] = useState({ status: undefined, date: null });
  const [rejectModalVisible, setRejectModalVisible] = useState(false);
  const [rejectionReason, setRejectionReason] = useState("");
  const [appointmentToReject, setAppointmentToReject] = useState(null);
  const [rejectionType, setRejectionType] = useState("predefined");
  const [selectedPredefinedReason, setSelectedPredefinedReason] = useState("");
  const [customReason, setCustomReason] = useState("");
  const [doctorStatus, setDoctorStatus] = useState(null);
  const dispatch = useDispatch();
  
  // Check doctor status
  useEffect(() => {
    const checkDoctorStatus = async () => {
      try {
        const response = await axios.post(
          "/api/doctor/get-doctor-info-by-user-id",
          {},
          {
            headers: {
              Authorization: `Bearer ${localStorage.getItem("token")}`,
            },
          }
        );
        
        if (response.data.success && response.data.data) {
          setDoctorStatus(response.data.data.status);
          
          // Show message based on doctor status
          if (response.data.data.status === "pending") {
            toast.success("Your doctor application is pending approval. You will have limited access until approved.");
          } else if (response.data.data.status === "rejected") {
            toast.error("Your doctor application has been rejected. Please contact support for more information.");
          }
        }
      } catch (error) {
        console.error("Error checking doctor status:", error);
      }
    };
    
    checkDoctorStatus();
  }, []);

  const getAppointmentsData = useCallback(async (showLoadingIndicator = true) => {
    try {
      if (showLoadingIndicator) {
        dispatch(showLoading());
      }
      const resposne = await axios.get(
        "/api/doctor/get-appointments-by-doctor-id",
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem("token")}`,
          },
        }
      );
      if (showLoadingIndicator) {
        dispatch(hideLoading());
      }
      if (resposne.data.success) {
        const base = resposne.data.data || [];
        // Enrich with user phone numbers if missing
        const enriched = await Promise.all(
          base.map(async (a) => {
            if (a?.userInfo?.phoneNumber) return a;
            try {
              const resp = await axios.post(
                "/api/user/get-user-info-by-id",
                { userId: a.userId },
                {
                  headers: { Authorization: `Bearer ${localStorage.getItem("token")}` },
                }
              );
              if (resp.data.success && resp.data.data) {
                return {
                  ...a,
                  userInfo: {
                    ...a.userInfo,
                    phoneNumber: resp.data.data.phoneNumber || "",
                  },
                };
              }
            } catch (_) {}
            return a;
          })
        );
        // Sort appointments by date (newest first)
        const sortedAppointments = [...enriched].sort((a, b) => {
          const dateA = moment(a.date, "DD-MM-YYYY");
          const dateB = moment(b.date, "DD-MM-YYYY");
          // If dates are equal, sort by time (newest first)
          if (dateA.isSame(dateB)) {
            const timeA = moment(a.time, "HH:mm");
            const timeB = moment(b.time, "HH:mm");
            return timeB.diff(timeA);
          }
          // Sort by date (newest first)
          return dateB.diff(dateA);
        });
        setAppointments(sortedAppointments);
      } else if (showLoadingIndicator) {
        toast.error(resposne.data.message || "Failed to fetch appointments");
      }
    } catch (error) {
      if (showLoadingIndicator) {
        dispatch(hideLoading());
        toast.error(error.response?.data?.message || "Failed to fetch appointments");
      } else {
        console.error("Error refreshing appointments:", error);
      }
    }
  }, [dispatch]);

  const filteredAppointments = appointments.filter((appt) => {
    const matchStatus = filters.status ? appt.status === filters.status : true;
    const matchDate = filters.date ? moment(appt.date, "DD-MM-YYYY").isSame(filters.date, "day") : true;
    return matchStatus && matchDate;
  });

  const changeAppointmentStatus = async (record, status, reason) => {
    try {
      dispatch(showLoading());
      const response = await axios.post(
        "/api/doctor/change-appointment-status",
        { 
          appointmentId : record._id, 
          status, 
          rejectionReason: status === "rejected" ? reason : undefined 
        },
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem("token")}`,
          },
        }
      );
      dispatch(hideLoading());
      
      if (response.data.success) {
        toast.success(response.data.message);
        await getAppointmentsData();
        if (status === "rejected") {
          setRejectModalVisible(false);
          setRejectionReason("");
          setAppointmentToReject(null);
          setRejectionType("predefined");
          setSelectedPredefinedReason("");
          setCustomReason("");
        }
        return Promise.resolve(response.data);
      } else {
        toast.error(response.data.message || "Failed to update appointment status");
        return Promise.reject(new Error(response.data.message || "Failed to update appointment status"));
      }
    } catch (error) {
      console.error('Error in changeAppointmentStatus:', error);
      const message = error?.response?.data?.message || "Error changing appointment status";
      toast.error(message);
      dispatch(hideLoading());
      return Promise.reject(error);
    }
  };

  const openRejectModal = (appointment) => {
    setAppointmentToReject(appointment);
    setRejectModalVisible(true);
    setRejectionReason("");
    setRejectionType("predefined");
    setSelectedPredefinedReason("");
    setCustomReason("");
  };

  const handleRejectSubmit = () => {
    if (!appointmentToReject) {
      toast.error("No appointment selected");
      return Promise.reject(new Error('No appointment selected'));
    }

    // Determine the final rejection reason based on type
    let finalReason = "";
    if (rejectionType === "predefined") {
      if (!selectedPredefinedReason) {
        toast.error("Please select a rejection reason");
        return Promise.reject(new Error('Please select a rejection reason'));
      }
      finalReason = selectedPredefinedReason;
    } else {
      if (!customReason.trim()) {
        toast.error("Please enter a custom rejection reason");
        return Promise.reject(new Error('Please enter a rejection reason'));
      }
      finalReason = customReason.trim();
    }

    // Return the promise from changeAppointmentStatus
    return changeAppointmentStatus(appointmentToReject, "rejected", finalReason)
      .then(() => {
        return Promise.resolve();
      })
      .catch((error) => {
        console.error('Error in handleRejectSubmit:', error);
        return Promise.reject(error);
      });
  };

  const handleRejectCancel = () => {
    setRejectModalVisible(false);
    setRejectionReason("");
    setAppointmentToReject(null);
    setRejectionType("predefined");
    setSelectedPredefinedReason("");
    setCustomReason("");
  };

  const completeAppointment = async (record) => {
    try {
      dispatch(showLoading());
      const response = await axios.post(
        "/api/doctor/complete-appointment",
        { appointmentId: record._id },
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem("token")}`,
          },
        }
      );
      dispatch(hideLoading());
      if (response.data.success) {
        toast.success(response.data.message);
        getAppointmentsData();
      }
    } catch (error) {
      toast.error("Error completing appointment");
      dispatch(hideLoading());
    }
  };

  // View/Edit options removed as requested

  const getStatusColor = (status) => {
    switch (status.toLowerCase()) {
      case 'pending':
        return 'orange';
      case 'approved':
        return 'blue';
      case 'completed':
        return 'green';
      case 'rejected':
        return 'red';
      default:
        return 'default';
    }
  };
  const columns = [
    {
      title: "Appointment ID",
      dataIndex: "_id",
      render: (text) => (
        <Text code style={{ fontSize: 12 }}>
          {text.substring(0, 8)}...
        </Text>
      ),
    },
    {
      title: "Patient",
      dataIndex: "userInfo",
      render: (text, record) => (
        <div style={{ display: 'flex', alignItems: 'center' }}>
          <Avatar size="small" icon={<UserOutlined />} style={{ marginRight: 8 }} />
          <div>
            <div style={{ fontWeight: 600 }}>{record.userInfo.name}</div>
            <div style={{ fontSize: 12, color: '#666' }}>{record.userInfo.email}</div>
          </div>
        </div>
      ),
    },
    {
      title: "Contact",
      dataIndex: "userInfo",
      render: (text, record) => (
        <div style={{ display: 'flex', alignItems: 'center' }}>
          <PhoneOutlined style={{ marginRight: 4, color: '#666' }} />
          <span style={{ fontFamily: 'monospace' }}>
            {record?.userInfo?.phoneNumber || record?.userId?.phoneNumber || 'N/A'}
          </span>
        </div>
      ),
    },
    {
      title: "Date & Time",
      dataIndex: "date",
      render: (text, record) => (
        <div style={{ display: 'flex', alignItems: 'center' }}>
          <CalendarOutlined style={{ marginRight: 4, color: '#666' }} />
          <div>
            <div style={{ fontWeight: 500 }}>{moment(record.date, "DD-MM-YYYY").format("MMM DD, YYYY")}</div>
            <div style={{ fontSize: 12, color: '#666' }}>{moment(record.time, "HH:mm").format("hh:mm A")}</div>
          </div>
        </div>
      ),
    },
    {
      title: "Symptoms",
      dataIndex: "symptoms",
      render: (symptoms) => (
        <div>
          {symptoms && symptoms.length > 0 ? (
            <div>
              {symptoms.map((symptom, index) => (
                <Tag key={index} color="blue" style={{ margin: 2 }}>
                  {symptom}
                </Tag>
              ))}
            </div>
          ) : (
            <Text type="secondary">No symptoms</Text>
          )}
        </div>
      ),
    },
    {
      title: "Status",
      dataIndex: "status",
      render: (status) => (
        <Tag color={getStatusColor(status)} style={{ borderRadius: 12, fontWeight: 600, textTransform: 'uppercase' }}>
          {status}
        </Tag>
      ),
    },
    {
      title: "Actions",
      dataIndex: "actions",
      render: (text, record) => (
        <Space>
          {/* View option removed */}
          {/* Edit option removed as requested */}
          {record.status === "pending" && (
            <>
              <Button
                type="primary"
                size="small"
                onClick={() => changeAppointmentStatus(record, "approved")}
                style={{ 
                  background: 'linear-gradient(135deg, #27ae60, #2ecc71)',
                  border: 'none',
                  borderRadius: 8
                }}
              >
                Approve
              </Button>
              <Button
                type="primary"
                danger
                size="small"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  openRejectModal(record);
                }}
                style={{ borderRadius: 8 }}
              >
                Reject
              </Button>
            </>
          )}
          {record.status === "approved" && (
            <Button
              type="primary"
              size="small"
              icon={<CheckCircleOutlined />}
              onClick={() => completeAppointment(record)}
              style={{ 
                background: 'linear-gradient(135deg, #00b894, #00a085)',
                border: 'none',
                borderRadius: 8
              }}
            >
              Complete
            </Button>
          )}
        </Space>
      ),
    },
  ];
  useEffect(() => {
    getAppointmentsData();
    const intervalId = setInterval(() => getAppointmentsData(false), 10000);
    return () => clearInterval(intervalId);
  }, [getAppointmentsData]);

  return (
    <Layout>
      <div className="doctor-appointments">
        <div className="d-flex justify-content-between align-items-center">
          <Title level={1} className="page-title">Appointments</Title>
          <Button 
            type="primary" 
            icon={<ReloadOutlined />}
            onClick={getAppointmentsData}
          >
            Refresh
          </Button>
        </div>
        <hr />
        
        {doctorStatus === "pending" && (
          <div style={{ 
            background: 'linear-gradient(135deg, #ff9800, #ff5722)', 
            color: 'white', 
            padding: '20px', 
            borderRadius: '12px', 
            marginBottom: '25px',
            textAlign: 'center',
            boxShadow: '0 4px 15px rgba(255, 152, 0, 0.3)',
            border: '1px solid rgba(255, 255, 255, 0.2)'
          }}>
            <h3 style={{ margin: 0, fontSize: '1.4rem', fontWeight: '600' }}>
              ⚠️ Application Pending Approval
            </h3>
            <p style={{ margin: '8px 0 0 0', fontSize: '1.1rem' }}>
              Your doctor application is currently under review. You will have limited access until approved.
            </p>
          </div>
        )}
        
        {doctorStatus === "rejected" && (
          <div style={{ 
            background: 'linear-gradient(135deg, #f44336, #d32f2f)', 
            color: 'white', 
            padding: '20px', 
            borderRadius: '12px', 
            marginBottom: '25px',
            textAlign: 'center',
            boxShadow: '0 4px 15px rgba(244, 67, 54, 0.3)',
            border: '1px solid rgba(255, 255, 255, 0.2)'
          }}>
            <h3 style={{ margin: 0, fontSize: '1.4rem', fontWeight: '600' }}>
              ❌ Application Rejected
            </h3>
            <p style={{ margin: '8px 0 0 0', fontSize: '1.1rem' }}>
              Your doctor application has been rejected. Please contact support for more information.
            </p>
          </div>
        )}
        
        {doctorStatus === "approved" ? (
          <>
            <Card className="mb-4">
              <div className="d-flex justify-content-between align-items-center flex-wrap">
                <div>
                  <Text strong className="me-2">Filter by Status:</Text>
                  <Select
                    style={{ width: 120 }}
                    placeholder="All Status"
                    allowClear
                    value={filters.status}
                    onChange={(value) => setFilters({ ...filters, status: value })}
                  >
                    <Select.Option value="pending">Pending</Select.Option>
                    <Select.Option value="approved">Approved</Select.Option>
                    <Select.Option value="rejected">Rejected</Select.Option>
                    <Select.Option value="completed">Completed</Select.Option>
                  </Select>
                </div>
                <div>
                  <Text strong className="me-2">Filter by Date:</Text>
                  <DatePicker
                    value={filters.date}
                    onChange={(date) => setFilters({ ...filters, date })}
                    placeholder="Select Date"
                  />
                </div>
                <Button 
                  onClick={() => setFilters({ status: undefined, date: null })}
                >
                  Clear Filters
                </Button>
              </div>
            </Card>

            <Table
              columns={columns}
              dataSource={filteredAppointments}
              pagination={{ pageSize: 10 }}
              rowKey="_id"
              locale={{ emptyText: "No appointments found" }}
            />
          </>
        ) : (
          <Card>
            <div style={{ textAlign: 'center', padding: '40px' }}>
              <Title level={3}>
                {doctorStatus === "pending" 
                  ? "Appointments will be available after your application is approved" 
                  : "Appointments are not available"}
              </Title>
              <p>
                {doctorStatus === "pending" 
                  ? "Your doctor application is currently under review. You will be able to manage appointments once approved." 
                  : "You don't have permission to view appointments."}
              </p>
            </div>
          </Card>
        )}
      </div>
      
      <Modal
        title="Reject Appointment"
        visible={rejectModalVisible}
        onOk={handleRejectSubmit}
        onCancel={handleRejectCancel}
        okText="Reject"
        cancelText="Cancel"
      >
        <Radio.Group 
          onChange={(e) => setRejectionType(e.target.value)} 
          value={rejectionType}
          style={{ marginBottom: 16 }}
        >
          <Radio value="predefined">Predefined Reasons</Radio>
          <Radio value="custom">Custom Reason</Radio>
        </Radio.Group>
        
        {rejectionType === "predefined" ? (
          <Select
            style={{ width: '100%' }}
            placeholder="Select a reason"
            value={selectedPredefinedReason}
            onChange={setSelectedPredefinedReason}
            options={[
              { value: "Doctor unavailable", label: "Doctor unavailable" },
              { value: "Time slot not available", label: "Time slot not available" },
              { value: "Patient needs specialist consultation", label: "Patient needs specialist consultation" },
              { value: "Insufficient information provided", label: "Insufficient information provided" },
              { value: "Other medical reasons", label: "Other medical reasons" }
            ]}
          />
        ) : (
          <Input.TextArea
            placeholder="Enter custom rejection reason"
            value={customReason}
            onChange={(e) => setCustomReason(e.target.value)}
            rows={4}
          />
        )}
      </Modal>
    </Layout>
  );
}

export default DoctorAppointments;
