import React from "react";
import { Button, Form, Input, Checkbox, Row, Col, Select, message } from "antd";
import { Link, useNavigate, useLocation } from "react-router-dom";
import toast from "react-hot-toast";
import axios from "../axiosConfig";
import { useDispatch } from "react-redux";
import { hideLoading, showLoading } from "../redux/alertsSlice";
import "./Authentication.css";

const { Option } = Select;

function Register() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const searchParams = new URLSearchParams(location.search);
  const next = searchParams.get("next");

  const onFinish = async (values) => {
    try {
      console.log("=== FORM SUBMISSION START ===");
      console.log("Registration form values:", values);
      
      // Validate form data before submitting
      if (!values.firstName || !values.lastName) {
        toast.error("Please enter your full name");
        console.log("Validation failed: Missing first name or last name");
        return;
      }
      
      if (!values.email) {
        toast.error("Please enter your email");
        console.log("Validation failed: Missing email");
        return;
      }
      
      if (!values.password || values.password.length < 6) {
        toast.error("Password must be at least 6 characters");
        console.log("Validation failed: Invalid password");
        return;
      }
      
      if (values.password !== values.confirmPassword) {
        toast.error("Passwords do not match");
        console.log("Validation failed: Passwords do not match");
        return;
      }
      
      if (!values.phoneNumber || !/^[0-9]{10,15}$/.test(values.phoneNumber)) {
        toast.error("Please enter a valid phone number (10-15 digits)");
        console.log("Validation failed: Invalid phone number");
        return;
      }
      
      if (!values.gender) {
        toast.error("Please select your gender");
        console.log("Validation failed: Missing gender");
        return;
      }
      
      if (!values.age || parseInt(values.age, 10) <= 0) {
        toast.error("Please enter a valid age");
        console.log("Validation failed: Invalid age");
        return;
      }
      
      if (!values.agree) {
        toast.error("Please agree to the Terms and Privacy Policy");
        console.log("Validation failed: Terms not agreed");
        return;
      }
      
      console.log("All validations passed, proceeding with registration...");
      dispatch(showLoading());
      
      // Prepare registration data (exclude confirmPassword and agree)
      const { confirmPassword, agree, ...registrationData } = values;
      const finalRegistrationData = {
        name: values.firstName + " " + values.lastName,
        email: values.email,
        password: values.password,
        age: parseInt(values.age, 10),
        phoneNumber: values.phoneNumber,
        gender: values.gender
      };
      
      console.log("Final registration data being sent:", finalRegistrationData);
      
      // Send registration request with better error handling
      let response;
      try {
        response = await axios.post("/api/user/register", finalRegistrationData);
      } catch (networkError) {
        dispatch(hideLoading());
        console.error("Network error during registration:", networkError);
        if (networkError.response) {
          // Server responded with error status
          console.error("Server error response:", networkError.response.data);
          toast.error(networkError.response.data.message || "Registration failed");
        } else if (networkError.request) {
          // Request was made but no response received
          console.error("No response received from server:", networkError.request);
          toast.error("Network error - please check your connection");
        } else {
          // Something else happened
          console.error("Error setting up request:", networkError.message);
          toast.error("Something went wrong: " + networkError.message);
        }
        return;
      }
      
      dispatch(hideLoading());
      console.log("Registration response:", response);
      if (response.data.success) {
        toast.success(response.data.message);
        console.log("Registration successful!");
        // If a deep link is provided, redirect to that page after registration
        if (next === "/apply-doctor") {
          navigate("/login?next=/apply-doctor");
        } else {
          navigate("/login");
        }
      } else {
        toast.error(response.data.message);
        console.log("Registration failed:", response.data.message);
      }
    } catch (error) {
      dispatch(hideLoading());
      console.error("Unexpected error during registration:", error);
      toast.error("Something went wrong");
    }
    console.log("=== FORM SUBMISSION END ===");
  };

  const onFinishFailed = (errorInfo) => {
    console.log('Form validation failed:', errorInfo);
    toast.error("Please check the form for errors");
  };
  
  // Custom validator for phone number
  const validatePhoneNumber = (_, value) => {
    if (!value) {
      return Promise.reject('Please input your phone number!');
    }
    if (!/^[0-9]{10,15}$/.test(value)) {
      return Promise.reject('Phone number must be 10-15 digits');
    }
    return Promise.resolve();
  };
  
  // Custom validator for age
  const validateAge = (_, value) => {
    if (!value) {
      return Promise.reject('Please input your age!');
    }
    const age = parseInt(value, 10);
    if (isNaN(age) || age <= 0 || age > 120) {
      return Promise.reject('Age must be a positive number between 1 and 120');
    }
    return Promise.resolve();
  };

  return (
    <div className="authentication">
      <div className="authentication-form card p-3" style={{ maxWidth: '500px', padding: '20px', height: 'auto', maxHeight: 'none' }}>
        <h1 className="card-title" style={{ fontSize: '1.8rem', marginBottom: '12px' }}>Create Account</h1>
        <p className="text-center" style={{ marginTop: -5, marginBottom: 10, fontSize: '0.9rem' }}>
          Join our platform today
        </p>
        <Form 
          layout="vertical" 
          onFinish={onFinish} 
          onFinishFailed={onFinishFailed}
          style={{ width: '100%' }}
        >
          <Row gutter={16}>
            <Col xs={24} md={12}>
              <Form.Item
                label={<span style={{ fontSize: '0.85rem' }}>First Name</span>}
                name="firstName"
                rules={[{ required: true, message: 'Please input your first name!' }]}
                style={{ marginBottom: '10px' }}
              >
                <Input placeholder="First Name" size="small" />
              </Form.Item>
            </Col>

            <Col xs={24} md={12}>
              <Form.Item
                label={<span style={{ fontSize: '0.85rem' }}>Last Name</span>}
                name="lastName"
                rules={[{ required: true, message: 'Please input your last name!' }]}
                style={{ marginBottom: '10px' }}
              >
                <Input placeholder="Last Name" size="small" />
              </Form.Item>
            </Col>

            <Col xs={24}>
              <Form.Item
                label={<span style={{ fontSize: '0.85rem' }}>Email</span>}
                name="email"
                rules={[
                  { required: true, message: 'Please input your email!' },
                  { type: 'email', message: 'Please enter a valid email!' }
                ]}
                style={{ marginBottom: '10px' }}
              >
                <Input placeholder="Email" type="email" size="small" />
              </Form.Item>
            </Col>

            <Col xs={24} md={12}>
              <Form.Item
                label={<span style={{ fontSize: '0.85rem' }}>Age</span>}
                name="age"
                rules={[
                  { required: true, validator: validateAge }
                ]}
                style={{ marginBottom: '10px' }}
              >
                <Input type="number" placeholder="Age" min="1" max="120" size="small" />
              </Form.Item>
            </Col>

            <Col xs={24} md={12}>
              <Form.Item
                label={<span style={{ fontSize: '0.85rem' }}>Phone Number</span>}
                name="phoneNumber"
                rules={[
                  { required: true, validator: validatePhoneNumber }
                ]}
                style={{ marginBottom: '10px' }}
              >
                <Input placeholder="Phone Number" maxLength={15} size="small" />
              </Form.Item>
            </Col>

            <Col xs={24} md={12}>
              <Form.Item
                label={<span style={{ fontSize: '0.85rem' }}>Gender</span>}
                name="gender"
                rules={[{ required: true, message: 'Please select your gender!' }]}
                style={{ marginBottom: '10px' }}
              >
                <Select placeholder="Select Gender" size="small">
                  <Option value="male">Male</Option>
                  <Option value="female">Female</Option>
                  <Option value="other">Other</Option>
                </Select>
              </Form.Item>
            </Col>

            {/* Password fields on the same line */}
            <Col xs={24} md={12}>
              <Form.Item
                label={<span style={{ fontSize: '0.85rem' }}>Password</span>}
                name="password"
                rules={[
                  { required: true, message: 'Please input your password!' },
                  { min: 6, message: 'Password must be at least 6 characters!' }
                ]}
                style={{ marginBottom: '10px' }}
              >
                <Input.Password placeholder="Password" size="small" />
              </Form.Item>
            </Col>

            {/* Confirm Password - same line as Password */}
            <Col xs={24} md={12}>
              <Form.Item
                label={<span style={{ fontSize: '0.85rem' }}>Confirm Password</span>}
                name="confirmPassword"
                dependencies={['password']}
                rules={[
                  { required: true, message: 'Please confirm your password!' },
                  ({ getFieldValue }) => ({
                    validator(_, value) {
                      if (!value || getFieldValue('password') === value) {
                        return Promise.resolve();
                      }
                      return Promise.reject(new Error('The two passwords do not match!'));
                    },
                  }),
                ]}
                style={{ marginBottom: '10px' }}
              >
                <Input.Password placeholder="Confirm Password" size="small" />
              </Form.Item>
            </Col>

            <Col xs={24}>
              <Form.Item
                name="agree"
                valuePropName="checked"
                rules={[{ required: true, message: 'Please agree to the Terms and Privacy Policy' }]}
                style={{ marginBottom: '10px' }}
              >
                <Checkbox style={{ fontSize: '0.8rem' }}>
                  I agree to the <a href="#" target="_blank" rel="noreferrer">Terms</a> and <a href="#" target="_blank" rel="noreferrer">Privacy Policy</a>
                </Checkbox>
              </Form.Item>
            </Col>

            <Col xs={24}>
              <Button
                className="primary-button my-2 full-width-button"
                htmlType="submit"
                size="large"
                style={{ 
                  height: '48px', 
                  fontSize: '16px', 
                  fontWeight: '600',
                  borderRadius: '8px',
                  background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                  border: 'none',
                  marginBottom: '15px'
                }}
              >
                Register
              </Button>
            </Col>

            <Col xs={24}>
              <Button
                className="full-width-button"
                size="large"
                style={{ 
                  height: '48px', 
                  fontSize: '16px', 
                  fontWeight: '600',
                  borderRadius: '8px',
                  borderColor: '#667eea',
                  color: '#667eea',
                  background: 'white'
                }}
                onClick={() => {
                  navigate("/login");
                }}
              >
                Back to Login
              </Button>
            </Col>


          </Row>
        </Form>
      </div>
    </div>
  );
}

export default Register;