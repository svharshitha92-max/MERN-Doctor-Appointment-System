import React, { useEffect, useState } from "react";
import "../layout.css";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { Badge } from "antd";
import axios from "../axiosConfig";
import { setUser } from "../redux/userSlice";
import toast from "react-hot-toast";

function Layout({ children }) {
  const [collapsed, setCollapsed] = useState(false);
  const { user } = useSelector((state) => state.user);
  const dispatch = useDispatch();

  const navigate = useNavigate();
  const location = useLocation();
  
  // Add CSS for pulse animation
  const pulseStyle = `
    @keyframes pulse {
      0% { transform: scale(1); }
      50% { transform: scale(1.1); }
      100% { transform: scale(1); }
    }
  `;
  
  // Lightweight polling to keep notifications up to date for all roles
  useEffect(() => {
    let intervalId;
    const fetchUser = async () => {
      try {
        const token = localStorage.getItem("token");
        console.log("Fetching user data with token:", token ? "Token exists" : "No token");
        
        // Check if token exists
        if (!token) {
          console.log("No token found in localStorage");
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
        if (response.data?.success && response.data?.data) {
          console.log("User data fetched:", {
            name: response.data.data.name,
            isDoctor: response.data.data.isDoctor,
            isAdmin: response.data.data.isAdmin,
            unseenNotifications: response.data.data.unseenNotifications?.length || 0,
            seenNotifications: response.data.data.seenNotifications?.length || 0,
            notifications: response.data.data.unseenNotifications
          });
          
          // Log notification details
          if (response.data.data.unseenNotifications?.length > 0) {
            console.log("Unseen notifications:", response.data.data.unseenNotifications);
          }
          
          dispatch(setUser(response.data.data));
        } else {
          console.log("Failed to fetch user data:", response.data);
          // If we get an auth error, clear the token
          if (response.data?.message?.includes("Auth failed")) {
            console.log("Auth failed, clearing token");
            localStorage.removeItem("token");
            navigate("/login");
          }
        }
      } catch (error) {
        console.log("Error fetching user info:", error);
        // If it's an auth error, clear the token
        if (error.response?.status === 401) {
          console.log("401 error, clearing token");
          localStorage.removeItem("token");
          navigate("/login");
        }
      }
    };
    if (localStorage.getItem("token")) {
      // Fetch immediately on load
      fetchUser();
      // Poll every 5 seconds for more responsive notifications
      intervalId = setInterval(fetchUser, 5000);
    }
    return () => {
      if (intervalId) clearInterval(intervalId);
    };
  }, [dispatch]);
  
  // Check if doctor has approved application
  const [isApprovedDoctor, setIsApprovedDoctor] = useState(false);
  const [doctorStatus, setDoctorStatus] = useState(null);
  
  useEffect(() => {
    const checkDoctorStatus = async () => {
      if (user?.isDoctor) {
        try {
          const token = localStorage.getItem("token");
          const doctorResponse = await axios.post(
            "/api/doctor/get-doctor-info-by-user-id",
            {},
            {
              headers: {
                Authorization: `Bearer ${token}`,
              },
            }
          );
          
          if (doctorResponse.data.success && doctorResponse.data.data) {
            setIsApprovedDoctor(doctorResponse.data.data.status === "approved");
            setDoctorStatus(doctorResponse.data.data.status);
          }
        } catch (error) {
          console.error("Error checking doctor status:", error);
        }
      }
    };
    
    if (user?.isDoctor) {
      checkDoctorStatus();
    }
  }, [user]);
  
  // Show a notification for doctors with pending applications
  useEffect(() => {
    if (user?.isDoctor && doctorStatus === "pending") {
      toast.success("Your doctor application is pending approval. You will have limited access until approved.", {
        duration: 10000,
        position: "top-center"
      });
    }
  }, [user, doctorStatus]);
  
  const userMenu = [
    {
      name: "Home",
      path: "/home",
      icon: "ri-home-line",
    },
    {
      name: "Appointments",
      path: "/appointments",
      icon: "ri-file-list-line",
    }
  ];

  const doctorMenu = [
    {
      name: "Dashboard",
      path: "/doctor/dashboard",
      icon: "ri-home-line",
    },
    {
      name: "Appointments",
      path: "/doctor/appointments",
      icon: "ri-file-list-line",
    },
    {
      name: "Availability",
      path: "/doctor/availability",
      icon: "ri-calendar-check-line",
    }
  ];

  const adminMenu = [
    {
      name: "Dashboard",
      path: "/admin/dashboard",
      icon: "ri-dashboard-line",
    },
    {
      name: "Users",
      path: "/admin/userslist",
      icon: "ri-user-line",
    },
    {
      name: "Doctors",
      path: "/admin/doctorslist",
      icon: "ri-user-star-line",
    },
    {
      name: "Profile",
      path: "/profile",
      icon: "ri-user-line",
    },
  ];

  // Use doctor menu only if user is an approved doctor
  const menuToBeRendered = user?.isAdmin ? adminMenu : (user?.isDoctor && isApprovedDoctor) ? doctorMenu : userMenu;
  const role = user?.isAdmin ? "Admin" : (user?.isDoctor && isApprovedDoctor) ? "Doctor" : "User";
  return (
    <div className="main">
      <style>{pulseStyle}</style>
      <div className="d-flex layout">
        <div className="sidebar">
          <div className="sidebar-header">
            <h1 className="logo">DOC-APP</h1>
            <h1 className="role">{role}</h1>
          </div>

          <div className="menu">
            {menuToBeRendered.map((menu) => {
              const isActive = location.pathname === menu.path;
              return (
                <div
                  key={menu.path}
                  className={`d-flex menu-item ${
                    isActive && "active-menu-item"
                  }`}
                >
                  <i className={menu.icon}></i>
                  {!collapsed && <Link to={menu.path}>{menu.name}</Link>}
                </div>
              );
            })}
            <div
              className={`d-flex menu-item `}
              onClick={() => {
                localStorage.clear();
                navigate("/login");
              }}
            >
              <i className="ri-logout-circle-line"></i>
              {!collapsed && <Link to="/login">Logout</Link>}
            </div>
          </div>
        </div>

        <div className="content">
          <div className="header">
            {collapsed ? (
              <i
                className="ri-menu-2-fill header-action-icon"
                onClick={() => setCollapsed(false)}
              ></i>
            ) : (
              <i
                className="ri-close-fill header-action-icon"
                onClick={() => setCollapsed(true)}
              ></i>
            )}

            <div className="d-flex align-items-center px-4">
              <Badge
                count={user?.unseenNotifications?.length || 0}
                onClick={() => navigate("/notifications")}
                style={{
                  cursor: 'pointer',
                  boxShadow: '0 0 0 2px #fff, 0 0 0 4px #1890ff'
                }}
              >
                <i 
                  className="ri-notification-line header-action-icon px-3"
                  style={{
                    fontSize: '22px',
                    color: user?.unseenNotifications?.length > 0 ? '#1890ff' : '#555',
                    animation: user?.unseenNotifications?.length > 0 ? 'pulse 1.5s infinite' : 'none'
                  }}
                ></i>
              </Badge>
              
              <Link className="anchor mx-2" to="/profile">
                {user?.name || "Profile"}
              </Link>
            </div>
          </div>

          <div className="body">{children}</div>
        </div>
      </div>
    </div>
  );
}

export default Layout;