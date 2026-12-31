import React, { useEffect, useState } from "react";
import { useDispatch } from "react-redux";
import Layout from "../components/Layout";
import { showLoading, hideLoading } from "../redux/alertsSlice";
import { toast } from "react-hot-toast";
import axios from "../axiosConfig";
import { Table, Card, Typography, Tag, Spin, Select, DatePicker, Row, Col, Button } from "antd";
import moment from "moment";
import "./Appointments.css";

const { Title } = Typography;
const { Option } = Select;
const { RangePicker } = DatePicker;

function Appointments() {
  const [appointments, setAppointments] = useState([]);
  const [filteredAppointments, setFilteredAppointments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("all");
  const [dateRange, setDateRange] = useState(null);
  const dispatch = useDispatch();
  
  const getAppointmentsData = async () => {
    try {
      dispatch(showLoading());
      setLoading(true);
      
      const token = localStorage.getItem("token");
      console.log("Fetching appointments with token:", token ? "Token exists" : "No token");
      
      if (!token) {
        console.log("No token for appointments, redirecting to login");
        // Redirect to login if no token
        window.location.href = "/login";
        return;
      }
      
      const response = await axios.get("/api/user/get-appointments-by-user-id", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      dispatch(hideLoading());
      setLoading(false);
      if (response.data.success) {
        // Sort appointments by date (newest first)
        const sortedAppointments = [...response.data.data].sort((a, b) => {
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
        setFilteredAppointments(sortedAppointments);
      } else {
        console.log("Failed to fetch appointments:", response.data);
        // If auth failed, redirect to login
        if (response.data?.message?.includes("Auth failed") || response.status === 401) {
          console.log("Auth failed for appointments, redirecting to login");
          localStorage.removeItem("token");
          window.location.href = "/login";
        }
      }
    } catch (error) {
      dispatch(hideLoading());
      setLoading(false);
      console.error("Error fetching appointments:", error);
      // If it's an auth error, redirect to login
      if (error.response?.status === 401) {
        console.log("401 error for appointments, redirecting to login");
        localStorage.removeItem("token");
        window.location.href = "/login";
      } else {
        toast.error("Failed to fetch appointments");
      }
    }
  };
  
  const getStatusColor = (status) => {
    switch (status.toLowerCase()) {
      case 'pending':
        return 'status-pending';
      case 'approved':
        return 'status-approved';
      case 'rejected':
        return 'status-rejected';
      case 'completed':
        return 'status-completed';
      default:
        return 'status-pending';
    }
  };

  const getStatusIcon = (status) => {
    switch (status.toLowerCase()) {
      case 'pending':
        return '⏳';
      case 'approved':
        return '✅';
      case 'rejected':
        return '❌';
      case 'completed':
        return '🎉';
      default:
        return '⏳';
    }
  };

  // Apply filters whenever appointments, statusFilter, or dateRange changes
  useEffect(() => {
    let result = [...appointments];
    
    // Apply status filter
    if (statusFilter !== "all") {
      result = result.filter(appointment => 
        appointment.status.toLowerCase() === statusFilter.toLowerCase()
      );
    }
    
    // Apply date range filter
    if (dateRange && dateRange.length === 2) {
      const [startDate, endDate] = dateRange;
      result = result.filter(appointment => {
        const appointmentDate = moment(appointment.date, "DD-MM-YYYY");
        return (
          appointmentDate.isSameOrAfter(startDate, 'day') && 
          appointmentDate.isSameOrBefore(endDate, 'day')
        );
      });
    }
    
    setFilteredAppointments(result);
  }, [appointments, statusFilter, dateRange]);

  const handleStatusFilterChange = (value) => {
    setStatusFilter(value);
  };

  const handleDateRangeChange = (dates) => {
    setDateRange(dates);
  };

  const clearFilters = () => {
    setStatusFilter("all");
    setDateRange(null);
  };

  const columns = [
    {
      title: "Appointment ID",
      dataIndex: "_id",
      render: (text) => (
        <span className="appointment-id">
          {text.substring(0, 8)}...
        </span>
      ),
    },
    {
      title: "Doctor",
      dataIndex: "name",
      render: (text, record) => (
        <span className="doctor-name">
          Dr. {record.doctorInfo.firstName} {record.doctorInfo.lastName}
        </span>
      ),
    },
    {
      title: "Contact",
      dataIndex: "phoneNumber",
      render: (text, record) => (
        <span className="phone-number">
          {record.doctorInfo.phoneNumber}
        </span>
      ),
    },
    {
      title: "Date & Time",
      dataIndex: "createdAt",
      render: (text, record) => (
        <span className="appointment-datetime">
          {moment(record.date, "DD-MM-YYYY").format("MMM DD, YYYY")} at {moment(record.time, "HH:mm").format("hh:mm A")}
        </span>
      ),
    },
    {
      title: "Symptoms",
      dataIndex: "symptoms",
      render: (symptoms) => (
        <div>
          {symptoms && symptoms.length > 0 ? (
            <div>
              {symptoms.slice(0, 3).map((symptom, index) => (
                <Tag key={index} color="blue" style={{ margin: 2 }}>
                  {symptom}
                </Tag>
              ))}
              {symptoms.length > 3 && (
                <Tag color="blue" style={{ margin: 2 }}>
                  +{symptoms.length - 3} more
                </Tag>
              )}
            </div>
          ) : (
            <span className="text-muted">No symptoms</span>
          )}
        </div>
      ),
    },
    {
      title: "Status",
      dataIndex: "status",
      render: (status) => (
        <Tag className={`status-badge ${getStatusColor(status)}`}>
          <span style={{ marginRight: 4 }}>{getStatusIcon(status)}</span>
          {status.toUpperCase()}
        </Tag>
      ),
    }
  ];
  
  useEffect(() => {
    getAppointmentsData();
  }, []);

  if (loading) {
    return (
      <Layout>
        <div className="appointments-page">
          <Title level={1} className="page-title">My Appointments</Title>
          <hr />
          <div className="appointments-loading">
            <Spin size="large" />
            <p>Loading your appointments...</p>
          </div>
        </div>
      </Layout>
    );
  }

  return (
    <Layout>
      <div className="appointments-page">
        <Title level={1} className="page-title">My Appointments</Title>
        <hr />
        
        {/* Filter Section */}
        <Card className="filter-section" style={{ marginBottom: 20 }}>
          <Row gutter={[16, 16]}>
            <Col xs={24} sm={12} md={8}>
              <div>
                <label style={{ display: 'block', marginBottom: 8, fontWeight: 500 }}>
                  Filter by Status
                </label>
                <Select
                  value={statusFilter}
                  onChange={handleStatusFilterChange}
                  style={{ width: '100%' }}
                  placeholder="Select status"
                >
                  <Option value="all">All Statuses</Option>
                  <Option value="pending">Pending</Option>
                  <Option value="approved">Approved</Option>
                  <Option value="rejected">Rejected</Option>
                  <Option value="completed">Completed</Option>
                </Select>
              </div>
            </Col>
            
            <Col xs={24} sm={12} md={8}>
              <div>
                <label style={{ display: 'block', marginBottom: 8, fontWeight: 500 }}>
                  Filter by Date Range
                </label>
                <RangePicker
                  value={dateRange}
                  onChange={handleDateRangeChange}
                  style={{ width: '100%' }}
                  placeholder={['Start Date', 'End Date']}
                />
              </div>
            </Col>
            
            <Col xs={24} sm={24} md={8}>
              <div style={{ display: 'flex', alignItems: 'flex-end', height: '100%' }}>
                <Button 
                  onClick={clearFilters}
                  style={{ 
                    width: '100%',
                    background: '#f0f2f5',
                    border: '1px solid #d9d9d9'
                  }}
                >
                  Clear Filters
                </Button>
              </div>
            </Col>
          </Row>
          
          <div style={{ marginTop: 16, color: '#666' }}>
            Showing {filteredAppointments.length} of {appointments.length} appointments
          </div>
        </Card>
        
        <Card className="appointments-table-container">
          {filteredAppointments.length > 0 ? (
            <Table 
              columns={columns} 
              dataSource={filteredAppointments} 
              pagination={{
                pageSize: 10,
                showSizeChanger: true,
                showQuickJumper: true,
                showTotal: (total, range) => 
                  `${range[0]}-${range[1]} of ${total} appointments`,
              }}
              scroll={{ x: 800 }}
            />
          ) : (
            <div className="empty-appointments">
              <Title level={3}>No Appointments Found</Title>
              <p>
                {appointments.length === 0 
                  ? "You haven't booked any appointments yet." 
                  : "No appointments match your current filters."}
              </p>
              {appointments.length > 0 && (
                <Button onClick={clearFilters} type="primary">
                  Clear Filters
                </Button>
              )}
            </div>
          )}
        </Card>
      </div>
    </Layout>
  );
}

export default Appointments;