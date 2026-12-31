import { Button, Form, Input, Card, Typography, message } from "antd";
import React, { useState, useEffect } from "react";
import toast from "react-hot-toast";
import { useDispatch } from "react-redux";
import { Link, useLocation, useNavigate } from "react-router-dom";
import axios from "../axiosConfig";
import { hideLoading, showLoading } from "../redux/alertsSlice";
import "./Authentication.css";



function Login() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const searchParams = new URLSearchParams(location.search);
  const next = searchParams.get("next");
  
  const [userRole, setUserRole] = useState(null);
  
  useEffect(() => {
    // If user is already logged in and trying to access apply-doctor, redirect directly
    if (localStorage.getItem("token") && next === "/apply-doctor") {
      navigate("/apply-doctor");
    }
  }, [next, navigate]);
  
  const onFinish = async (values) => {
    try {
      console.log("Login attempt with next parameter:", next);
      dispatch(showLoading());
      const response = await axios.post("/api/user/login", values);
      dispatch(hideLoading());
      if (response.data.success) {
        toast.success(response.data.message);
        localStorage.setItem("token", response.data.data);
        
        // If a deep link is provided, honor it
        if (next) {
          console.log("Redirecting to next page:", next);
          // Use setTimeout to ensure token is set before navigation
          setTimeout(() => {
            navigate(next);
          }, 100);
          return;
        }
        
        // Fetch user info to determine role
        try {
          const userResponse = await axios.post(
            "/api/user/get-user-info-by-id",
            {},
            {
              headers: {
                Authorization: `Bearer ${response.data.data}`,
              },
            }
          );
          
          if (userResponse.data.success) {
            const userData = userResponse.data.data;
            
            // Navigate based on user role
            if (userData.isAdmin) {
              navigate("/admin/dashboard");
            } else if (userData.isDoctor) {
              // Check if doctor has an approved application
              try {
                const doctorResponse = await axios.post(
                  "/api/doctor/get-doctor-info-by-user-id",
                  {},
                  {
                    headers: {
                      Authorization: `Bearer ${response.data.data}`,
                    },
                  }
                );
                
                if (doctorResponse.data.success && doctorResponse.data.data) {
                  const doctorData = doctorResponse.data.data;
                  // Only navigate to doctor dashboard if application is approved
                  if (doctorData.status === "approved") {
                    navigate("/doctor/dashboard");
                  } else {
                    // If doctor application is pending or rejected, show appropriate message
                    if (doctorData.status === "pending") {
                      toast.success("Your doctor application is pending approval. You will be redirected to the user dashboard for now.");
                    } else if (doctorData.status === "rejected") {
                      toast.error("Your doctor application has been rejected. You will be redirected to the user dashboard.");
                    }
                    navigate("/home");
                  }
                } else {
                  // Doctor not found, redirect to user dashboard
                  navigate("/home");
                }
              } catch (doctorError) {
                console.error("Error fetching doctor info:", doctorError);
                // If there's an error fetching doctor info, redirect to user dashboard
                navigate("/home");
              }
            } else {
              // Check if user wants to apply as doctor
              if (next === "/apply-doctor") {
                navigate("/apply-doctor");
              } else {
                navigate("/home");
              }
            }
          } else {
            // Fallback to user dashboard
            navigate("/home");
          }
        } catch (userError) {
          console.error("Error fetching user info:", userError);
          // Fallback to user dashboard
          navigate("/home");
        }
      } else {
        toast.error(response.data.message);
      }
    } catch (error) {
      dispatch(hideLoading());
      console.error("Login error:", error);
      toast.error("Something went wrong");
    }
  };

  return (
    <div className="authentication">
      <div className="authentication-form card p-3">
        <h1 className="card-title">Welcome Back</h1>
        <p className="text-center" style={{ marginTop: -8, marginBottom: 16 }}>
          Login to your account
        </p>
        <Form layout="vertical" onFinish={onFinish}>
          <Form.Item 
            label="Email" 
            name="email"
            rules={[
              { required: true, message: 'Please input your email!' },
              { type: 'email', message: 'Please enter a valid email!' }
            ]}
          >
            <Input placeholder="Email" type="email" />
          </Form.Item>
          <Form.Item 
            label="Password" 
            name="password"
            rules={[{ required: true, message: 'Please input your password!' }]}
          >
            <Input.Password placeholder="Password" />
          </Form.Item>

          <Button className="primary-button my-2 full-width-button" htmlType="submit">
            LOGIN
          </Button>

          <div className="d-flex justify-content-between align-items-center mt-3">
            <Link to="/register" className="anchor">Create Account</Link>
            <Link to="/" className="anchor">← Back to Home</Link>
          </div>
          
          {/* Apply as Doctor Section */}
          <div style={{ 
            marginTop: '24px',
            padding: '20px',
            borderRadius: '12px',
            background: 'linear-gradient(135deg, rgba(17, 153, 142, 0.1), rgba(56, 239, 125, 0.1))',
            border: '2px solid rgba(17, 153, 142, 0.2)'
          }}>
            <h3 className="text-center" style={{ 
              fontSize: '1rem', 
              fontWeight: '600',
              color: '#11998e',
              marginBottom: '8px'
            }}>
              Are you a Doctor?
            </h3>
            <p className="text-center" style={{ marginBottom: '12px', color: '#555', fontSize: '0.85rem' }}>
              Join our platform and connect with patients
            </p>
            <Button 
              className="full-width-button" 
              onClick={() => navigate('/apply-doctor-combined')}
              style={{
                background: 'linear-gradient(135deg, #11998e, #38ef7d)',
                border: 'none',
                borderRadius: '8px',
                color: 'white',
                fontWeight: '600',
                height: '40px',
                fontSize: '13px',
                textTransform: 'uppercase',
                letterSpacing: '0.5px',
                boxShadow: '0 4px 12px rgba(17, 153, 142, 0.3)',
                transition: 'all 0.3s ease'
              }}
            >
              APPLY AS A DOCTOR
            </Button>
          </div>
        </Form>
      </div>
    </div>
  );
}

export default Login;