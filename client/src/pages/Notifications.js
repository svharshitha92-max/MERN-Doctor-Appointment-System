import { Card, Button, Badge, Avatar, Tag, Typography, Empty, Divider, Space, message, Spin, Modal, Input, Select, Popconfirm } from "antd";
import { 
  BellOutlined, 
  CheckCircleOutlined, 
  ClockCircleOutlined, 
  InfoCircleOutlined,
  DeleteOutlined,
  CheckOutlined,
  CloseOutlined,
  ReloadOutlined
} from "@ant-design/icons";
import axios from "../axiosConfig";
import React, { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import Layout from "../components/Layout";
import { hideLoading, showLoading } from "../redux/alertsSlice";
import { setUser } from "../redux/userSlice";
import moment from "moment";
import "./Notifications.css";

const { Text } = Typography;
const { Option } = Select;

function Notifications() {
  const {user} = useSelector((state) => state.user);
  const navigate = useNavigate();
  const dispatch = useDispatch();
  const [rejectModalVisible, setRejectModalVisible] = useState(false);
  const [rejectionReason, setRejectionReason] = useState("");
  const [pendingRejection, setPendingRejection] = useState(null);
  const [filterType, setFilterType] = useState("all");
  const [viewSeenOnly, setViewSeenOnly] = useState(false); // New state to toggle seen notifications view
  
  // Refresh from the server whenever notifications are opened.
  useEffect(() => {
    let isMounted = true;

    const fetchUserData = async () => {
      try {
        const token = localStorage.getItem("token");

        if (!token) {
          navigate("/login");
          return;
        }
        
        const response = await axios.post(
          "/api/user/get-user-info-by-id",
          {},
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );

        if (isMounted && response.data?.success && response.data?.data) {
          dispatch(setUser(response.data.data));
        }
      } catch (error) {
        if (isMounted) {
          console.error("Error fetching user data in Notifications component:", error);
        }
        if (isMounted && error.response?.status === 401) {
          localStorage.removeItem("token");
          navigate("/login");
        }
      }
    };

    fetchUserData();
    return () => {
      isMounted = false;
    };
  }, [dispatch, navigate]);
  
  // Debug logging for user state
  console.log("=== NOTIFICATIONS COMPONENT RENDER ===");
  console.log("User state:", user);
  
  // Handle case where user data is not loaded yet
  if (!user) {
    console.log("User data not loaded yet, showing loading state");
    return (
      <Layout>
        <div className="notifications-page">
          <div className="d-flex justify-content-between align-items-center mb-4">
            <div>
              <h1 className="page-title">
                <BellOutlined style={{ marginRight: 12, fontSize: '2.2rem' }} />
                Notifications
              </h1>
              <p className="text-muted">Loading notifications...</p>
            </div>
          </div>
          <Card className="notifications-container">
            <div style={{ textAlign: 'center', padding: '40px' }}>
              <Spin size="large" />
              <p style={{ marginTop: 16 }}>Loading your notifications...</p>
            </div>
          </Card>
        </div>
      </Layout>
    );
  }
  
  // Ensure notifications are arrays, even if undefined or null
  const unseen = Array.isArray(user?.unseenNotifications) ? user.unseenNotifications : [];
  const seen = Array.isArray(user?.seenNotifications) ? user.seenNotifications : [];
  
  // Combine all notifications and sort by creation date (newest first)
  const allNotifications = [...unseen, ...seen].sort((a, b) => {
    const dateA = new Date(a.createdAt || a.timestamp || 0);
    const dateB = new Date(b.createdAt || b.timestamp || 0);
    return dateB - dateA; // Descending order (newest first)
  });
  
  // Sort seen notifications by creation date (newest first)
  const sortedSeen = [...seen].sort((a, b) => {
    const dateA = new Date(a.createdAt || a.timestamp || 0);
    const dateB = new Date(b.createdAt || b.timestamp || 0);
    return dateB - dateA; // Descending order (newest first)
  });
  
  // Filter notifications based on selected filter type
  const filterNotifications = (notifications) => {
    if (filterType === "all") return notifications;
    
    return notifications.filter(notification => {
      // Filter by notification type
      switch (filterType) {
        case "new-appointments":
          return ["new-appointment", "appointment-booked", "new-appointment-request"].includes(notification.type);
        case "appointment-booked":
          return notification.type === "appointment-booked" || notification.type === "new-appointment-request";
        case "reminder":
          return notification.type === "appointment-reminder";
        case "accept":
          return notification.type === "appointment-status-changed" && notification.message?.includes("approved");
        case "reject":
          return notification.type === "appointment-status-changed" && notification.message?.includes("rejected");
        case "rejected-appointments":
          return notification.type === "appointment-status-changed" && notification.message?.includes("rejected");
        case "doctor-applications":
          return notification.type === "new-doctor-request" || notification.type === "new-doctor-request-changed";
        default:
          return notification.type === filterType;
      }
    });
  };
  
  // Apply filters to notifications
  let filteredNotifications = allNotifications;
  
  // If viewSeenOnly is true, show only seen notifications
  if (viewSeenOnly) {
    filteredNotifications = sortedSeen;
  }
  
  // Apply type filter
  filteredNotifications = filterNotifications(filteredNotifications);
  
  // Debug logging
  console.log("=== NOTIFICATIONS DEBUG ===");
  console.log("User object:", user);
  console.log("User isDoctor:", user?.isDoctor);
  console.log("User isAdmin:", user?.isAdmin);
  console.log("User isUser:", !user?.isDoctor && !user?.isAdmin);
  console.log("Unseen notifications count:", unseen.length);
  console.log("Seen notifications count:", seen.length);
  console.log("All notifications count:", allNotifications.length);
  console.log("Filtered notifications count:", filteredNotifications.length);
  console.log("Current filter type:", filterType);
  console.log("View seen only:", viewSeenOnly);
  console.log("========================");
  
  const handleAppointmentAction = async (appointmentId, action, notificationIndex, reason) => {
    console.log('handleAppointmentAction called with:', { appointmentId, action, notificationIndex, reason });
    
    const status = action === 'accept' ? 'approved' : 'rejected';
    console.log('Computed status:', status);
    
    // For reject actions, we need to collect a reason first
    if (status === "rejected" && !reason) {
      console.log('Reject action without reason - opening modal');
      openRejectModal(appointmentId, notificationIndex);
      return;
    }
    
    try {
      dispatch(showLoading());
      const response = await axios.post(
        "/api/doctor/change-appointment-status",
        { 
          appointmentId, 
          status,
          rejectionReason: status === 'rejected' ? reason : undefined
        },
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem("token")}`,
          },
        }
      );
      console.log('API response:', response);
      dispatch(hideLoading());
      
      if (response.data.success) {
        message.success(response.data.message);
        console.log('API call successful');
        
        // For reject actions, close the modal and clear state first
        if (status === "rejected") {
          console.log('Closing reject modal');
          setRejectModalVisible(false);
          setRejectionReason("");
          setPendingRejection(null);
        }
        
        // Refresh user data from server to get updated notifications
        try {
          console.log('Refreshing user data');
          const userResponse = await axios.post(
            "/api/user/get-user-info-by-id",
            {},
            {
              headers: {
                Authorization: `Bearer ${localStorage.getItem("token")}`,
              },
            }
          );
          
          if (userResponse.data.success) {
            console.log('User data refreshed:', userResponse.data.data);
            dispatch(setUser(userResponse.data.data));
          }
        } catch (userError) {
          console.error("Error refreshing user data:", userError);
        }
      } else {
        console.log('API call failed:', response.data.message);
        message.error(response.data.message);
      }
    } catch (error) {
      dispatch(hideLoading());
      console.error("Error updating appointment:", error);
      console.log('Error details:', {
        message: error.message,
        response: error.response?.data,
        status: error.response?.status
      });
      message.error("Failed to update appointment: " + (error.response?.data?.message || error.message || "Unknown error"));
      if (status === "rejected") {
        console.log('Closing reject modal due to error');
        setRejectModalVisible(false);
        setPendingRejection(null);
      }
    }
  };

  const openRejectModal = (appointmentId, notificationIndex) => {
    console.log('openRejectModal called with:', { appointmentId, notificationIndex });
    setPendingRejection({ appointmentId, notificationIndex });
    setRejectModalVisible(true);
  };

  const handleRejectConfirm = () => {
    console.log('handleRejectConfirm called');
    console.log('rejectionReason:', rejectionReason);
    console.log('pendingRejection:', pendingRejection);
    
    if (!rejectionReason.trim()) {
      console.log('Rejection reason is empty');
      return message.error("Please provide a rejection reason");
    }
    if (!pendingRejection?.appointmentId) {
      console.log('Appointment ID is missing');
      return message.error("Unable to find appointment details for this notification");
    }
    
    console.log('Calling handleAppointmentAction with:', {
      appointmentId: pendingRejection.appointmentId,
      action: 'reject',
      notificationIndex: pendingRejection.notificationIndex,
      reason: rejectionReason.trim()
    });
    
    handleAppointmentAction(
      pendingRejection.appointmentId,
      'reject',
      pendingRejection.notificationIndex,
      rejectionReason.trim()
    );
  };

  const handleRejectCancel = () => {
    console.log('handleRejectCancel called');
    setRejectModalVisible(false);
    setPendingRejection(null);
    setRejectionReason("");
  };

  const handleNotificationClick = (notification) => {
    try {
      console.log("Notification clicked:", notification);
      // Prefer explicit onClickPath from backend. Fallback by type if missing.
      if (notification.onClickPath) {
        return navigate(notification.onClickPath);
      }
      if (notification.type === "new-doctor-request" && notification.data?.doctorId) {
        return navigate(`/admin/doctor-application/${notification.data.doctorId}`);
      }
      if (user?.isDoctor) {
        return navigate("/doctor/appointments");
      }
      if (user?.isAdmin) {
        return navigate("/admin/dashboard");
      }
      return navigate("/appointments");
    } catch (error) {
      console.error("Error handling notification click:", error);
      message.error("Failed to navigate: " + (error.message || "Unknown error"));
    }
  };

  const markAllAsSeen = async () => {
    try {
      console.log("Attempting to mark all notifications as seen for user:", user._id);
      
      // Validate user ID
      if (!user?._id) {
        toast.error("User not found");
        return;
      }
      
      dispatch(showLoading());
      const response = await axios.post("/api/user/mark-all-notifications-as-seen", {userId : user._id} , {
        headers: {
          Authorization : `Bearer ${localStorage.getItem("token")}`
        }
      });
      dispatch(hideLoading());
      console.log("Mark all as seen response:", response.data);
      
      if (response.data.success) {
        toast.success("All notifications marked as read");
        
        // Always use the updated user data from the response
        if (response.data.data) {
          console.log("Updating user with response data");
          dispatch(setUser(response.data.data));
        } else {
          // Fallback to refresh user data
          console.log("No user data in response, refreshing from server");
          try {
            const userResponse = await axios.post(
              "/api/user/get-user-info-by-id",
              {},
              {
                headers: {
                  Authorization: `Bearer ${localStorage.getItem("token")}`,
                },
              }
            );
            
            if (userResponse.data.success) {
              console.log("User data refreshed from server:", userResponse.data.data);
              dispatch(setUser(userResponse.data.data));
            } else {
              console.error("Failed to refresh user data:", userResponse.data.message);
            }
          } catch (error) {
            console.error("Error refreshing user data:", error);
            toast.error("Notifications marked as read but UI update failed. Please refresh the page.");
          }
        }
      } else {
        toast.error(response.data.message || "Failed to mark all notifications as read");
      }
    } catch (error) {
      dispatch(hideLoading());
      console.error("Error marking notifications as seen:", error);
      console.error("Error response:", error.response);
      toast.error("Failed to mark all notifications as read: " + (error.response?.data?.message || error.message || "Unknown error"));
    }
  }

  const deleteAll = async () => {
    try {
      console.log("Attempting to delete all notifications for user:", user._id);
      
      // Validate user ID
      if (!user?._id) {
        toast.error("User not found");
        return;
      }
      
      dispatch(showLoading());
      const response = await axios.post("/api/user/delete-all-notifications", {userId : user._id} , {
        headers: {
          Authorization : `Bearer ${localStorage.getItem("token")}`
        }
      });
      dispatch(hideLoading());
      console.log("Delete all notifications response:", response.data);
      
      if (response.data.success) {
        toast.success("All notifications deleted successfully");
        
        // Always use the updated user data from the response
        if (response.data.data) {
          console.log("Updating user with response data");
          dispatch(setUser(response.data.data));
        } else {
          // Fallback to refresh user data
          console.log("No user data in response, refreshing from server");
          try {
            const userResponse = await axios.post(
              "/api/user/get-user-info-by-id",
              {},
              {
                headers: {
                  Authorization: `Bearer ${localStorage.getItem("token")}`,
                },
              }
            );
            
            if (userResponse.data.success) {
              console.log("User data refreshed from server:", userResponse.data.data);
              dispatch(setUser(userResponse.data.data));
            } else {
              console.error("Failed to refresh user data:", userResponse.data.message);
            }
          } catch (error) {
            console.error("Error refreshing user data:", error);
            toast.error("Notifications deleted but UI update failed. Please refresh the page.");
          }
        }
      } else {
        toast.error(response.data.message || "Failed to delete all notifications");
      }
    } catch (error) {
      dispatch(hideLoading());
      console.error("Error deleting notifications:", error);
      console.error("Error response:", error.response);
      toast.error("Failed to delete all notifications: " + (error.response?.data?.message || error.message || "Unknown error"));
    }
  }

  // Function to delete a single notification
  const deleteNotification = async (notificationId) => {
    try {
      console.log("Attempting to delete notification with ID:", notificationId);
      console.log("Notification ID type:", typeof notificationId);
      
      // Validate notificationId
      if (!notificationId) {
        toast.error("Invalid notification ID");
        return;
      }
      
      dispatch(showLoading());
      const response = await axios.post("/api/user/delete-notification", { notificationId } , {
        headers: {
          Authorization : `Bearer ${localStorage.getItem("token")}`
        }
      });
      dispatch(hideLoading());
      console.log("Delete notification response:", response.data);
      
      if (response.data.success) {
        toast.success("Notification deleted successfully");
        console.log("Notification deleted, updating UI");
        
        // Always use the updated user data from the response
        if (response.data.data) {
          console.log("Updating user with response data");
          dispatch(setUser(response.data.data));
        } else {
          // Fallback to refresh user data
          console.log("No user data in response, refreshing from server");
          try {
            const userResponse = await axios.post(
              "/api/user/get-user-info-by-id",
              {},
              {
                headers: {
                  Authorization: `Bearer ${localStorage.getItem("token")}`,
                },
              }
            );
            
            if (userResponse.data.success) {
              console.log("User data refreshed from server:", userResponse.data.data);
              dispatch(setUser(userResponse.data.data));
            } else {
              console.error("Failed to refresh user data:", userResponse.data.message);
            }
          } catch (error) {
            console.error("Error refreshing user data:", error);
            toast.error("Notification deleted but UI update failed. Please refresh the page.");
          }
        }
      } else {
        toast.error(response.data.message || "Failed to delete notification");
      }
    } catch (error) {
      dispatch(hideLoading());
      console.error("Error deleting notification:", error);
      console.error("Error response:", error.response);
      toast.error("Failed to delete notification: " + (error.response?.data?.message || error.message || "Unknown error"));
    }
  }

  // Function to mark a single notification as seen
  const markAsSeen = async (notificationId) => {
    try {
      console.log("Attempting to mark notification as seen with ID:", notificationId);
      
      // Validate notificationId
      if (!notificationId) {
        toast.error("Invalid notification ID");
        return;
      }
      
      dispatch(showLoading());
      const response = await axios.post("/api/user/mark-notification-as-seen", { notificationId } , {
        headers: {
          Authorization : `Bearer ${localStorage.getItem("token")}`
        }
      });
      dispatch(hideLoading());
      console.log("Mark as seen response:", response.data);
      
      if (response.data.success) {
        toast.success("Notification marked as read");
        
        // Always use the updated user data from the response
        if (response.data.data) {
          console.log("Updating user with response data");
          dispatch(setUser(response.data.data));
        } else {
          // Fallback to refresh user data
          console.log("No user data in response, refreshing from server");
          try {
            const userResponse = await axios.post(
              "/api/user/get-user-info-by-id",
              {},
              {
                headers: {
                  Authorization: `Bearer ${localStorage.getItem("token")}`,
                },
              }
            );
            
            if (userResponse.data.success) {
              console.log("User data refreshed from server:", userResponse.data.data);
              dispatch(setUser(userResponse.data.data));
            } else {
              console.error("Failed to refresh user data:", userResponse.data.message);
            }
          } catch (error) {
            console.error("Error refreshing user data:", error);
            toast.error("Notification marked as read but UI update failed. Please refresh the page.");
          }
        }
      } else {
        toast.error(response.data.message || "Failed to mark notification as read");
      }
    } catch (error) {
      dispatch(hideLoading());
      console.error("Error marking notification as seen:", error);
      console.error("Error response:", error.response);
      toast.error("Failed to mark notification as read: " + (error.response?.data?.message || error.message || "Unknown error"));
    }
  }

  const getNotificationIcon = (type) => {
    console.log("Getting icon for notification type:", type);
    switch (type) {
      case 'new-doctor-request':
        return <InfoCircleOutlined style={{ color: '#1890ff' }} />;
      case 'new-doctor-request-changed':
        return <CheckCircleOutlined style={{ color: '#52c41a' }} />;
      case 'new-appointment-request':
        return <ClockCircleOutlined style={{ color: '#faad14' }} />;
      case 'appointment-reminder':
        return <BellOutlined style={{ color: '#ff4757' }} />;
      case 'appointment-status-changed':
        return <InfoCircleOutlined style={{ color: '#1890ff' }} />;
      case 'appointment-completed':
        return <CheckCircleOutlined style={{ color: '#52c41a' }} />;
      case 'appointment-booked':
        return <CheckCircleOutlined style={{ color: '#52c41a' }} />;
      case 'appointment-updated':
        return <InfoCircleOutlined style={{ color: '#1890ff' }} />;
      case 'new-appointment':
        return <ClockCircleOutlined style={{ color: '#faad14' }} />;
      default:
        console.log("Unknown notification type for icon, using default bell icon:", type);
        return <BellOutlined style={{ color: '#722ed1' }} />;
    }
  };

  const getNotificationType = (type) => {
    console.log("Getting notification type for:", type);
    switch (type) {
      case 'new-doctor-request-changed':
      case 'appointment-completed':
      case 'appointment-booked':
        return 'success';
      case 'new-appointment-request':
      case 'new-appointment':
        return null;
      case 'appointment-reminder':
        return 'reminder';
      case 'appointment-status-changed':
      case 'appointment-updated':
        return 'info';
      default:
        console.log("Unknown notification type, defaulting to info:", type);
        return 'info';
    }
  };

  // Function to check if a notification is seen
  const isNotificationSeen = (notification) => {
    // Debug log
    console.log("Checking if notification is seen:", notification);
    
    // Validate inputs
    if (!notification || !Array.isArray(seen)) {
      console.log("Invalid inputs for isNotificationSeen");
      return false;
    }
    
    const result = seen.some(seenNotification => {
      // Debug log for each comparison
      console.log("Comparing with seen notification:", seenNotification);
      
      // Check for match
      const isMatch = seenNotification._id === notification._id || 
                     seenNotification.message === notification.message ||
                     seenNotification.createdAt === notification.createdAt;
                     
      console.log("Match result:", isMatch);
      return isMatch;
    });
    
    console.log("Final seen status:", result);
    return result;
  };

  const NotificationItem = ({ notification, index }) => {
    console.log(`NotificationItem called for index ${index}:`, notification);
    console.log(`Notification type:`, notification?.type);
    console.log(`Notification message:`, notification?.message);
    console.log(`Notification data field:`, notification?.data);
    console.log(`Notification _id:`, notification?._id);
    console.log(`Notification createdAt:`, notification?.createdAt);
    
    // Check if notification is valid
    if (!notification) {
      console.warn(`Invalid notification object received at index: ${index}`);
      return null;
    }
    
    // Check if notification is seen
    const seenStatus = isNotificationSeen(notification);
    console.log(`Seen status for notification ${index}:`, seenStatus);
    
    try {
      const type = getNotificationType(notification.type);
      console.log(`Notification type for ${index}:`, type);
      
      // Check if this is a new appointment request for doctors
      const isAppointmentRequest = notification?.type === 'new-appointment-request' && !seenStatus;
      const appointmentId = notification?.data?.appointmentId;
      
      console.log(`isAppointmentRequest: ${isAppointmentRequest}`);
      console.log(`appointmentId: ${appointmentId}`);
      
      // Derive a visible message if backend didn't set one (handle older records defensively)
      const displayMessage = notification?.message
        || notification?.data?.message
        || (notification?.type === 'new-doctor-request'
            ? `${notification?.data?.name || 'A doctor'} has applied for a doctor account`
            : notification?.type === 'new-doctor-request-changed'
            ? `Doctor application was ${notification.status || 'updated'}`
            : notification?.type === 'new-appointment-request'
            ? `You have a new appointment request`
            : notification?.type === 'new-appointment'
            ? `A new appointment has been created`
            : notification?.type === 'appointment-booked'
            ? `Your appointment has been booked successfully`
            : notification?.type === 'appointment-completed'
            ? `Your appointment has been completed`
            : notification?.type === 'appointment-status-changed'
            ? `Your appointment status has changed`
            : notification?.type === 'appointment-updated'
            ? `Your appointment has been updated`
            : 'You have a new notification');
      const createdAt = notification?.createdAt || notification?.timestamp || Date.now();
      
      console.log(`Display message for ${index}:`, displayMessage);
      
      return (
        <Card 
          className={`notification-card ${!seenStatus ? 'notification-unread' : ''}`}
          size="small"
          style={{ marginBottom: 16, cursor: 'pointer' }}
          onClick={() => handleNotificationClick(notification)}
          hoverable
        >
          <div className="d-flex align-items-start">
            <Avatar 
              size={48} 
              icon={getNotificationIcon(notification.type)}
              className="notification-avatar"
              style={{ 
                background: seenStatus ? 'linear-gradient(135deg, #95a5a6, #7f8c8d)' : 'linear-gradient(135deg, #667eea, #764ba2)',
                boxShadow: seenStatus ? '0 2px 8px rgba(149, 165, 166, 0.3)' : '0 4px 12px rgba(102, 126, 234, 0.3)'
              }}
            />
            <div className="notification-content" style={{ flex: 1, marginLeft: 16 }}>
              <div className="d-flex justify-content-between align-items-start">
                <div style={{ flex: 1 }}>
                  <Text strong style={{ 
                    fontSize: 16,
                    display: 'block',
                    marginBottom: 6,
                    color: seenStatus ? '#374151' : '#111827' /* darker for better readability */
                  }}>
                    {notification.type === 'new-doctor-request' ? 'New Doctor Application' :
                     notification.type === 'new-doctor-request-changed' ? 'Doctor Application Updated' :
                     notification.type === 'new-appointment-request' ? 'New Appointment Request' :
                     notification.type === 'new-appointment' ? 'New Appointment' :
                     notification.type === 'appointment-booked' ? 'Appointment Booked' :
                     notification.type === 'appointment-completed' ? 'Appointment Completed' :
                     notification.type === 'appointment-status-changed' ? 'Appointment Status Changed' :
                     notification.type === 'appointment-updated' ? 'Appointment Updated' :
                     notification.type === 'appointment-reminder' ? '🔔 Appointment Reminder' :
                     `Notification (${notification.type || 'Unknown'})`}
                  </Text>
                  <Text style={{ 
                    fontSize: 14,
                    lineHeight: 1.6,
                    color: '#1f2937'
                  }}>
                    {displayMessage}
                  </Text>
                  
                  {/* Accept/Reject buttons for appointment requests */}
 
                  {isAppointmentRequest && appointmentId && !seenStatus && (
                    <Space style={{ marginTop: 12 }}>
                      <Button
                        type="primary"
                        icon={<CheckOutlined />}
                        size="small"
                        style={{
                          background: '#52c41a',
                          borderColor: '#52c41a'
                        }}
                        onClick={(e) => {
                          e.stopPropagation();
                          handleAppointmentAction(appointmentId, 'accept', index);
                        }}
                      >
                        Accept
                      </Button>
                      <Button
                        danger
                        icon={<CloseOutlined />}
                        size="small"
                        onClick={(e) => {
                          e.stopPropagation();
                          console.log('Reject button clicked with:', { appointmentId, index });
                          openRejectModal(appointmentId, index);
                        }}
                      >
                        Reject
                      </Button>
                    </Space>
                  )
                }
                </div>
                <div className="notification-actions">
                  <Space>
                    {/* Mark as seen button - only show for unseen notifications */}
                    {!seenStatus && (
                      <Button 
                        type="text" 
                        icon={<CheckOutlined />}
                        onClick={(e) => {
                          e.stopPropagation();
                          console.log("Marking notification as seen with ID:", notification._id);
                          markAsSeen(notification._id);
                        }}
                        title="Mark as seen"
                      />
                    )}
                    {/* Delete button for all notifications */}
                    <Popconfirm
                      title="Delete notification"
                      description="Are you sure you want to delete this notification? This action cannot be undone."
                      onConfirm={(e) => {
                        e.stopPropagation();
                        console.log("Deleting notification:", notification);
                        // Create a composite identifier that includes multiple fields for better matching
                        const notificationIdentifier = {
                          _id: notification._id,
                          message: notification.message,
                          type: notification.type,
                          createdAt: notification.createdAt
                        };
                        deleteNotification(JSON.stringify(notificationIdentifier));
                      }}
                      okText="Yes, Delete"
                      cancelText="Cancel"
                      onCancel={(e) => e.stopPropagation()}
                    >
                      <Button 
                        type="text" 
                        icon={<DeleteOutlined />} 
                        onClick={(e) => e.stopPropagation()}
                        title="Delete notification"
                        danger
                      />
                    </Popconfirm>
                  </Space>
                </div>
              </div>
              <Divider style={{ margin: '12px 0 8px 0', borderColor: '#e9ecef' }} />
              <div className="d-flex justify-content-between align-items-center">
                {type && (
                  <Tag color={type} size="small" style={{ borderRadius: 12, fontWeight: 600 }}>
                    {type.toUpperCase()}
                  </Tag>
                )}
                <Text type="secondary" style={{ 
                  fontSize: 12, 
                  display: 'flex', 
                  alignItems: 'center',
                  color: '#95a5a6'
                }}>
                  <ClockCircleOutlined style={{ marginRight: 6, fontSize: 12 }} />
                  {moment(createdAt).isValid() ? moment(createdAt).fromNow() : 'Just now'}
                </Text>
              </div>
            </div>
          </div>
        </Card>
      );
    } catch (error) {
      console.error(`Error rendering notification ${index}:`, error);
      console.error(`Notification data for error:`, notification);
      return (
        <Card 
          className="notification-card notification-error"
          size="small"
          style={{ marginBottom: 16, border: '1px solid #ff4757' }}
        >
          <div className="d-flex align-items-start">
            <Avatar 
              size={48} 
              icon={<InfoCircleOutlined style={{ color: '#ff4757' }} />}
              className="notification-avatar"
              style={{ 
                background: 'linear-gradient(135deg, #ff6b6b, #ff4757)',
                boxShadow: '0 2px 8px rgba(255, 71, 87, 0.3)'
              }}
            />
            <div className="notification-content" style={{ flex: 1, marginLeft: 16 }}>
              <Text strong style={{ 
                fontSize: 16,
                display: 'block',
                marginBottom: 6,
                color: '#ff4757'
              }}>
                Error Displaying Notification
              </Text>
              <Text style={{ 
                fontSize: 14,
                lineHeight: 1.6,
                color: '#1f2937'
              }}>
                An error occurred while displaying this notification. Please check the console for details.
              </Text>
              <Text type="secondary" style={{ 
                fontSize: 12, 
                display: 'block',
                marginTop: 8,
                color: '#95a5a6'
              }}>
                Type: {notification?.type || 'Unknown'}
              </Text>
            </div>
          </div>
        </Card>
      );
    }
  };

  return (
    <Layout>
      <div className="notifications-page">
        <div className="d-flex justify-content-between align-items-center mb-4">
          <div>
            <h1 className="page-title">
              <BellOutlined style={{ marginRight: 12, fontSize: '2.2rem' }} />
              Notifications
            </h1>
            <p className="text-muted">Stay updated with your appointment activities and system updates</p>
          </div>
          <div className="d-flex align-items-center">
            {unseen.length > 0 && (
              <Button 
                type="primary" 
                icon={<CheckOutlined />}
                onClick={markAllAsSeen}
                size="large"
                style={{ marginRight: 12 }}
              >
                Seen Notification
              </Button>
            )}
            {seen.length > 0 && (
              <Button 
                type={viewSeenOnly ? "primary" : "default"}
                icon={<CheckCircleOutlined />}
                onClick={() => setViewSeenOnly(!viewSeenOnly)}
                size="large"
                style={{ marginRight: 12 }}
              >
                {viewSeenOnly ? "Show All Notifications" : "Show Seen Only"}
              </Button>
            )}
            <Button 
              type="default" 
              icon={<ReloadOutlined />}
              onClick={async () => {
                try {
                  console.log("Force refreshing user data");
                  const response = await axios.post(
                    "/api/user/get-user-info-by-id",
                    {},
                    {
                      headers: {
                        Authorization: `Bearer ${localStorage.getItem("token")}`,
                      },
                    }
                  );
                  
                  if (response.data?.success && response.data?.data) {
                    console.log("User data refreshed:", response.data.data);
                    dispatch(setUser(response.data.data));
                    message.success("Notifications refreshed");
                  }
                } catch (error) {
                  console.error("Error refreshing user data:", error);
                  message.error("Failed to refresh notifications");
                }
              }}
              size="large"
            >
              Refresh
            </Button>
          </div>
        </div>
        
        <Card className="notifications-container">
          {/* Filter Section */}
          <div style={{ marginBottom: 20, padding: '16px', background: '#f8f9fa', borderRadius: '8px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '16px', flexWrap: 'wrap' }}>
              <span style={{ fontWeight: '500' }}>Filter by type:</span>
              <Select
                value={filterType}
                onChange={setFilterType}
                style={{ minWidth: '200px' }}
                size="large"
                disabled={viewSeenOnly} // Disable filter when viewing seen only
              >
                <Option value="all">All Notifications</Option>
                {(user?.isDoctor || user?.isAdmin) && <Option value="doctor-applications">Doctor Applications</Option>}
                <Option value="new-appointments">New Appointments</Option>
                <Option value="reminder">Appointment Reminders</Option>
                {user?.isDoctor && <Option value="rejected-appointments">Rejected Appointments</Option>}
                <Option value="appointment-booked">Booked Appointments</Option>
                <Option value="appointment-completed">Completed Appointments</Option>
                <Option value="accept">Accepted Appointments</Option>
                <Option value="reject">Rejected Appointments</Option>
              </Select>
              {!viewSeenOnly && filterType !== "all" && (
                <span style={{ color: '#6c757d' }}>
                  Showing {filteredNotifications.length} of {allNotifications.length} notifications
                </span>
              )}
              {viewSeenOnly && (
                <span style={{ color: '#6c757d' }}>
                  Showing {filteredNotifications.length} of {seen.length} seen notifications
                </span>
              )}
            </div>
          </div>
          
          <div>
            {filteredNotifications.length === 0 ? (
              <Empty 
                description={
                  <div style={{ textAlign: 'center' }}>
                    <BellOutlined style={{ fontSize: 48, color: '#bdc3c7', marginBottom: 16 }} />
                    <div style={{ fontSize: 18, color: '#6c757d', marginBottom: 8 }}>
                      {filterType === "all" ? "No notifications yet" : `No ${filterType} notifications`}
                    </div>
                    <div style={{ fontSize: 14, color: '#95a5a6' }}>
                      {filterType === "all" 
                        ? "Your notifications will appear here" 
                        : `No ${filterType} notifications found`}
                    </div>
                  </div>
                }
                image={null}
              />
            ) : (
              <div>
                <div style={{ marginBottom: 16, padding: 12, background: '#e3f2fd', borderRadius: 4 }}>
                  <strong>
                    {viewSeenOnly 
                      ? `Showing ${filteredNotifications.length} seen notifications (recent first)` 
                      : filterType === "all" 
                        ? `Showing all ${filteredNotifications.length} notifications (recent first)` 
                        : `Showing ${filteredNotifications.length} ${filterType} notifications (recent first)`}
                  </strong>
                </div>
                {filteredNotifications.map((notification, index) => {
                  console.log(`Rendering notification ${index}:`, notification);
                  // Additional debug info
                  console.log(`Notification ${index} type:`, notification?.type);
                  console.log(`Notification ${index} message:`, notification?.message);
                  console.log(`Notification ${index} data:`, notification?.data);
                  console.log(`Notification ${index} _id:`, notification?._id);
                  console.log(`Notification ${index} createdAt:`, notification?.createdAt);
                  
                  // Check if notification is valid
                  if (!notification) {
                    console.warn(`Notification at index ${index} is null or undefined`);
                    return (
                      <Card key={index} style={{ marginBottom: 16, border: '1px solid #ff4757' }}>
                        <Text type="danger">Invalid notification at index {index}</Text>
                      </Card>
                    );
                  }
                  
                  return (
                    <NotificationItem 
                      key={notification._id || index} 
                      notification={notification} 
                      index={index}
                    />
                  );
                })}
              </div>
            )}
          </div>
        </Card>
      </div>
      <Modal
        title="Reject Appointment"
        open={rejectModalVisible}
        onOk={handleRejectConfirm}
        onCancel={handleRejectCancel}
        okText="Reject"
        okButtonProps={{ danger: true }}
        destroyOnClose
      >
        <Typography.Paragraph>
          Please share a short reason. The patient will see this message in their notification.
        </Typography.Paragraph>
        <Input.TextArea
          rows={4}
          placeholder="Enter rejection reason"
          value={rejectionReason}
          onChange={(e) => setRejectionReason(e.target.value)}
          maxLength={500}
        />
        <Typography.Text type="secondary">
          {rejectionReason.length}/500 characters
        </Typography.Text>
      </Modal>
    </Layout>
  );
}

export default Notifications;