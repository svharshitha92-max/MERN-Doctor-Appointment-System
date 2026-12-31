import React, { useEffect, useState } from "react";
import Layout from "../../components/Layout";
import axios from "../../axiosConfig";
import { Card, Row, Col, List, Typography, Tag, Button, Space, message, Empty, Avatar, Divider, Tooltip, Popconfirm } from "antd";
import { CheckCircleOutlined, CloseCircleOutlined, BellOutlined, CheckOutlined, DeleteOutlined } from "@ant-design/icons";
import moment from "moment";

const { Title, Text } = Typography;

function DoctorDashboard() {
  const [doctor, setDoctor] = useState(null);
  const [appointments, setAppointments] = useState([]);
  const [doctorStatus, setDoctorStatus] = useState(null);

  const fetchDoctorInfo = async () => {
    try {
      const res = await axios.post(
        "/api/doctor/get-doctor-info-by-user-id",
        {},
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem("token")}`,
          },
        }
      );
      if (res.data.success) {
        setDoctor(res.data.data);
        setDoctorStatus(res.data.data.status);
        
        // Show message based on doctor status
        if (res.data.data.status === "pending") {
          message.info("Your doctor application is pending approval. You will have limited access until approved.");
        } else if (res.data.data.status === "rejected") {
          message.error("Your doctor application has been rejected. Please contact support for more information.");
        }
      }
    } catch (error) {
      console.error("Error fetching doctor info:", error);
      message.error("Error fetching doctor information");
    }
  };

  const fetchAppointments = async () => {
    try {
      const res = await axios.get("/api/doctor/get-appointments-by-doctor-id", {
        headers: {
          Authorization: `Bearer ${localStorage.getItem("token")}`,
        },
      });
      if (res.data.success) {
        const newAppointments = res.data.data || [];
        setAppointments(newAppointments);
        
        console.log("Fetched appointments:", newAppointments);
        const upcomingAppointments = newAppointments.filter((a) => a.status === "pending");
        console.log("Upcoming appointments count:", upcomingAppointments.length);
      }
    } catch (error) {
      console.log("Error fetching appointments:", error);
    }
  };


  const changeAppointmentStatus = async (record, status) => {
    try {
      const response = await axios.post(
        "/api/doctor/change-appointment-status",
        { appointmentId: record._id, status: status },
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem("token")}`,
          },
        }
      );
      
      if (response.data.success) {
        message.success(response.data.message);
        fetchAppointments();
      }
    } catch (error) {
      message.error("Error changing appointment status");
    }
  };

  useEffect(() => {
    fetchDoctorInfo();
    fetchAppointments();
    
    const interval = setInterval(() => {
      fetchAppointments();
    }, 10000);
    
    return () => clearInterval(interval);
  }, []);

  const upcoming = appointments.filter((a) => a.status === "pending");
  const completed = appointments.filter((a) => a.status === "completed");

  return (
    <Layout>
      <div className="p-2">
        <style>
          {`
            @keyframes pulse {
              0% { transform: scale(1); }
              50% { transform: scale(1.02); }
              100% { transform: scale(1); }
            }
            .notification-unseen {
              background: rgba(24, 144, 255, 0.05);
              border-left: 4px solid #1890ff;
            }
            .notification-seen {
              background: rgba(82, 196, 26, 0.02);
              border-left: 4px solid #52c41a;
            }
          `}
        </style>
        <Title level={2}>Doctor Dashboard</Title>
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
        {upcoming.length > 0 && doctorStatus === "approved" && (
          <div style={{ 
            background: 'linear-gradient(135deg, #ff6b6b, #ff8e53)', 
            color: 'white', 
            padding: '20px', 
            borderRadius: '12px', 
            marginBottom: '25px',
            textAlign: 'center',
            boxShadow: '0 4px 15px rgba(255, 107, 107, 0.3)',
            border: '1px solid rgba(255, 255, 255, 0.2)',
            animation: 'pulse 2s infinite'
          }}>
            <h3 style={{ margin: 0, fontSize: '1.4rem', fontWeight: '600' }}>
              📢 You have {upcoming.length} new appointment request{upcoming.length > 1 ? 's' : ''}!
            </h3>
            <p style={{ margin: '8px 0 0 0', fontSize: '1.1rem' }}>
              Please review and respond below
            </p>
            <div style={{ marginTop: '10px' }}>
              <button 
                onClick={() => window.scrollTo({ top: document.getElementById('appointments-section').offsetTop, behavior: 'smooth' })}
                style={{
                  background: 'rgba(255, 255, 255, 0.2)',
                  border: '1px solid rgba(255, 255, 255, 0.3)',
                  borderRadius: '20px',
                  padding: '8px 20px',
                  color: 'white',
                  cursor: 'pointer',
                  fontWeight: '500',
                  transition: 'all 0.3s ease'
                }}
                onMouseEnter={(e) => {
                  e.target.style.background = 'rgba(255, 255, 255, 0.3)';
                }}
                onMouseLeave={(e) => {
                  e.target.style.background = 'rgba(255, 255, 255, 0.2)';
                }}
              >
                View Appointments ↓
              </button>
            </div>
          </div>
        )}
        <Row gutter={[16, 16]}>
          <Col xs={24} sm={12} lg={6}>
            <Card>
              <Title level={4}>Total Appointments</Title>
              <Title level={2}>{appointments.length}</Title>
            </Card>
          </Col>
          <Col xs={24} sm={12} lg={6}>
            <Card>
              <Title level={4}>Upcoming</Title>
              <Title level={2}>{upcoming.length}</Title>
            </Card>
          </Col>
          <Col xs={24} sm={12} lg={6}>
            <Card>
              <Title level={4}>Completed</Title>
              <Title level={2}>{completed.length}</Title>
            </Card>
          </Col>
        </Row>

        <Card className="mt-3" title="New Appointment Requests" id="appointments-section">
          {doctorStatus === "approved" ? (
            <List
              dataSource={upcoming}
              locale={{ emptyText: "No new appointment requests" }}
              renderItem={(item) => (
                <List.Item>
                  <div style={{ width: "100%" }}>
                    <Row>
                      <Col span={6}>
                        <Text strong>Patient:</Text> {item.userInfo?.name || "Unknown"}
                      </Col>
                      <Col span={4}>
                        <Text strong>Date:</Text> {item.date}
                      </Col>
                      <Col span={4}>
                        <Text strong>Time:</Text> {item.time}
                      </Col>
                      <Col span={4}>
                        <Tag color="orange">{item.status}</Tag>
                      </Col>
                      <Col span={6}>
                        <Space>
                          <Button
                            type="primary"
                            size="small"
                            icon={<CheckCircleOutlined />}
                            onClick={() => changeAppointmentStatus(item, "approved")}
                            style={{ 
                              background: 'linear-gradient(135deg, #27ae60, #2ecc71)',
                              border: 'none',
                            }}
                          >
                            Approve
                          </Button>
                          <Button
                            type="primary"
                            size="small"
                            icon={<CloseCircleOutlined />}
                            onClick={() => changeAppointmentStatus(item, "rejected")}
                            style={{ 
                              background: 'linear-gradient(135deg, #e74c3c, #c0392b)',
                              border: 'none',
                            }}
                          >
                            Reject
                          </Button>
                        </Space>
                      </Col>
                    </Row>
                  </div>
                </List.Item>
              )}
            />
          ) : (
            <div style={{ textAlign: 'center', padding: '40px' }}>
              <Title level={4}>
                {doctorStatus === "pending" 
                  ? "Appointment requests will be available after your application is approved" 
                  : "Appointment requests are not available"}
              </Title>
              <p>
                {doctorStatus === "pending" 
                  ? "Your doctor application is currently under review. You will be able to manage appointments once approved." 
                  : "You don't have permission to view appointment requests."}
              </p>
            </div>
          )}
        </Card>
      </div>
    </Layout>
  );
}

export default DoctorDashboard;







