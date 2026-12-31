import React, { useState } from "react";
import { Button, Col, Form, Input, Row, TimePicker, Upload, Card, message } from "antd";
import { UploadOutlined } from "@ant-design/icons";
import { useNavigate } from "react-router-dom";
import { useDispatch } from "react-redux";
import { showLoading, hideLoading } from "../redux/alertsSlice";
import toast from "react-hot-toast";
import axios from "../axiosConfig";
import moment from "moment";
import "../pages/Authentication.css";

function ApplyDoctorCombined() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [form] = Form.useForm();
  
  // Test API connectivity on component mount
  React.useEffect(() => {
    const testApi = async () => {
      try {
        console.log("Testing API connectivity...");
        const response = await axios.get("/api/user/test");
        console.log("API test response:", response.data);
      } catch (error) {
        console.error("API test failed:", error);
      }
    };
    
    testApi();
  }, []);
  
  // Scrolling content state
  const [currentSlide, setCurrentSlide] = useState(0);
  
  // Content for the scrolling side panel
  const scrollingContent = [
    {
      title: "Why Join Our Platform?",
      description: "Connect with patients and grow your practice with our comprehensive healthcare platform."
    },
    {
      title: "Easy Registration",
      description: "Complete your registration and application in one simple step with our streamlined process."
    },
    {
      title: "Verified Patients",
      description: "Access to a large network of verified patients looking for quality healthcare services."
    },
    {
      title: "Flexible Scheduling",
      description: "Set your own availability and manage appointments according to your convenience."
    },
    {
      title: "Secure Payments",
      description: "Receive payments securely through our trusted payment gateway system."
    },
    {
      title: "Professional Growth",
      description: "Access continuing education resources and professional development opportunities."
    }
  ];
  
  // Auto-scroll the content
  React.useEffect(() => {
    const interval = setInterval(() => {
      setCurrentSlide(prev => (prev + 1) % scrollingContent.length);
    }, 3000);
    
    return () => clearInterval(interval);
  }, [scrollingContent.length]);

  const normFile = (e) => {
    if (Array.isArray(e)) {
      return e;
    }
    return e?.fileList;
  };

  const handleFormSubmit = async (values) => {
    console.log("Form submit button clicked");
    console.log("Received values:", values);
    
    try {
      // If values aren't passed, validate form fields first
      if (!values) {
        console.log("No values received, validating form fields...");
        values = await form.validateFields();
        console.log("Form validation successful, received values:", values);
      }
      
      // Remove confirmPassword from values as it's not needed for submission
      const { confirmPassword, ...submissionValues } = values;
      
      // Log detailed information about the values before validation
      if (submissionValues) {
        console.log("Detailed values check before validation:");
        console.log("Values type:", typeof submissionValues);
        console.log("Values keys:", Object.keys(submissionValues));
        
        // Check specific fields
        console.log("First Name:", submissionValues.firstName);
        console.log("Last Name:", submissionValues.lastName);
        console.log("Email:", submissionValues.email);
        console.log("Age:", submissionValues.age, "Type:", typeof submissionValues.age);
        console.log("Phone Number:", submissionValues.phoneNumber);
        console.log("Gender:", submissionValues.gender);
        console.log("Password:", submissionValues.password ? "[PROVIDED]" : "[MISSING]");
        console.log("Address:", submissionValues.address);
        console.log("Specialization:", submissionValues.specialization);
        console.log("Experience:", submissionValues.experience, "Type:", typeof submissionValues.experience);
        console.log("Fee Per Consultation:", submissionValues.feePerConsultation, "Type:", typeof submissionValues.feePerConsultation);
        console.log("Medical College:", submissionValues.medicalCollege);
        console.log("Graduation Year:", submissionValues.graduationYear, "Type:", typeof submissionValues.graduationYear);
        
        console.log("Photo:", submissionValues.photo);
        console.log("MBBS Certificate:", submissionValues.mbbsCertificate);
        console.log("Internship Certificate:", submissionValues.internshipCertificate);
        console.log("Morning Shift:", submissionValues.morningShift);
        console.log("Afternoon Shift:", submissionValues.afternoonShift);
        
        // Check if files are arrays
        if (submissionValues.photo) {
          console.log("Photo type:", typeof submissionValues.photo);
          console.log("Photo isArray:", Array.isArray(submissionValues.photo));
          if (Array.isArray(submissionValues.photo)) {
            console.log("Photo length:", submissionValues.photo.length);
          }
        }
        
        // Check shift timings
        if (submissionValues.morningShift) {
          console.log("Morning Shift type:", typeof submissionValues.morningShift);
          console.log("Morning Shift isArray:", Array.isArray(submissionValues.morningShift));
          if (Array.isArray(submissionValues.morningShift)) {
            console.log("Morning Shift length:", submissionValues.morningShift.length);
            if (submissionValues.morningShift.length > 0) {
              console.log("Morning Shift[0]:", submissionValues.morningShift[0]);
              console.log("Morning Shift[1]:", submissionValues.morningShift[1]);
            }
          }
        }
        
        if (submissionValues.afternoonShift) {
          console.log("Afternoon Shift type:", typeof submissionValues.afternoonShift);
          console.log("Afternoon Shift isArray:", Array.isArray(submissionValues.afternoonShift));
          if (Array.isArray(submissionValues.afternoonShift)) {
            console.log("Afternoon Shift length:", submissionValues.afternoonShift.length);
            if (submissionValues.afternoonShift.length > 0) {
              console.log("Afternoon Shift[0]:", submissionValues.afternoonShift[0]);
              console.log("Afternoon Shift[1]:", submissionValues.afternoonShift[1]);
            }
          }
        }
      }
      
      // Check if all required basic fields are present
      const requiredFields = [
        'firstName', 'lastName', 'email', 'password', 'phoneNumber', 'age', 'gender',
        'address', 'specialization', 'medicalCollege', 'experience', 'feePerConsultation', 
        'graduationYear'
      ];
      
      for (const field of requiredFields) {
        if (!submissionValues[field] || submissionValues[field].toString().trim() === '') {
          const errorMessage = `Please fill in your ${field.replace(/([A-Z])/g, ' $1').toLowerCase()}`;
          console.log("Basic field validation error:", errorMessage);
          console.log("Field details:", {
            fieldName: field,
            fieldValue: submissionValues[field],
            fieldType: typeof submissionValues[field]
          });
          toast.error(errorMessage);
          throw new Error(errorMessage);
        }
      }
      
      // Check numeric fields
      const numericFields = [
        { name: 'age', min: 1, max: 120 },
        { name: 'experience', min: 0, max: 70 },
        { name: 'feePerConsultation', min: 1, max: 100000 },
        { name: 'graduationYear', min: 1900, max: new Date().getFullYear() }
      ];
      
      for (const field of numericFields) {
        let value = submissionValues[field.name];
        // Convert to number if it's a string
        if (typeof value === 'string') {
          value = Number(value);
        }
        
        // Check if it's a valid number
        if (isNaN(value) || value < field.min || value > field.max) {
          const errorMessage = `${field.name.replace(/([A-Z])/g, ' $1').toLowerCase()} must be between ${field.min} and ${field.max}`;
          console.log(`${field.name} validation error:`, errorMessage);
          console.log(`${field.name} field details:`, {
            fieldValue: submissionValues[field.name],
            fieldType: typeof submissionValues[field.name],
            convertedValue: value,
            isValid: !isNaN(value)
          });
          toast.error(errorMessage);
          throw new Error(errorMessage);
        }
      }
      
      // Check if all required files are present
      const requiredFiles = ['photo', 'mbbsCertificate', 'internshipCertificate'];
      for (const fileField of requiredFiles) {
        if (!submissionValues[fileField] || !Array.isArray(submissionValues[fileField]) || submissionValues[fileField].length === 0) {
          const errorMessage = `Please upload your ${fileField.replace(/([A-Z])/g, ' $1').toLowerCase()}`;
          console.log("File validation error:", errorMessage);
          console.log("File field details:", {
            fieldName: fileField,
            fieldValue: submissionValues[fileField],
            isArray: Array.isArray(submissionValues[fileField]),
            length: submissionValues[fileField] ? submissionValues[fileField].length : 'undefined'
          });
          toast.error(errorMessage);
          throw new Error(errorMessage);
        }
      }
      
      // Check if shift fields are present and valid
      if (!submissionValues.morningShift || !Array.isArray(submissionValues.morningShift) || submissionValues.morningShift.length !== 2) {
        const errorMessage = "Please select valid morning shift timings";
        console.log("Morning shift validation error:", errorMessage);
        console.log("Morning shift details:", {
          fieldValue: submissionValues.morningShift,
          isArray: Array.isArray(submissionValues.morningShift),
          length: submissionValues.morningShift ? submissionValues.morningShift.length : 'undefined'
        });
        toast.error(errorMessage);
        throw new Error(errorMessage);
      }
      
      if (!submissionValues.afternoonShift || !Array.isArray(submissionValues.afternoonShift) || submissionValues.afternoonShift.length !== 2) {
        const errorMessage = "Please select valid afternoon shift timings";
        console.log("Afternoon shift validation error:", errorMessage);
        console.log("Afternoon shift details:", {
          fieldValue: submissionValues.afternoonShift,
          isArray: Array.isArray(submissionValues.afternoonShift),
          length: submissionValues.afternoonShift ? submissionValues.afternoonShift.length : 'undefined'
        });
        toast.error(errorMessage);
        throw new Error(errorMessage);
      }
      
      // Additional validation for shift times
      const morningStart = moment(submissionValues.morningShift[0]);
      const morningEnd = moment(submissionValues.morningShift[1]);
      const afternoonStart = moment(submissionValues.afternoonShift[0]);
      const afternoonEnd = moment(submissionValues.afternoonShift[1]);

      if (!morningStart.isValid() || !morningEnd.isValid() || 
          !afternoonStart.isValid() || !afternoonEnd.isValid()) {
        toast.error("Please select valid shift timing values");
        throw new Error("Please select valid shift timing values");
      }

      // Ensure shift times are in the correct format
      if (morningStart.isSameOrAfter(morningEnd)) {
        toast.error("Morning shift start time must be before end time");
        throw new Error("Morning shift start time must be before end time");
      }

      if (afternoonStart.isSameOrAfter(afternoonEnd)) {
        toast.error("Afternoon shift start time must be before end time");
        throw new Error("Afternoon shift start time must be before end time");
      }

      dispatch(showLoading());

      // Create FormData object to handle file uploads
      const formData = new FormData();

      // Append all form fields
      Object.keys(submissionValues).forEach(key => {
        if (key === 'photo' && submissionValues[key] && submissionValues[key].length > 0) {
          formData.append('photo', submissionValues[key][0].originFileObj);
        } else if (key === 'mbbsCertificate' && submissionValues[key] && submissionValues[key].length > 0) {
          formData.append('mbbsCertificate', submissionValues[key][0].originFileObj);
        } else if (key === 'internshipCertificate' && submissionValues[key] && submissionValues[key].length > 0) {
          formData.append('internshipCertificate', submissionValues[key][0].originFileObj);
        } else if (key === 'morningShift' && submissionValues[key] && submissionValues[key].length === 2) {
          try {
            // Handle both moment objects and raw time values
            let morningStart, morningEnd;
            if (moment.isMoment(submissionValues.morningShift[0])) {
              morningStart = submissionValues.morningShift[0];
            } else {
              morningStart = moment(submissionValues.morningShift[0]);
            }
            
            if (moment.isMoment(submissionValues.morningShift[1])) {
              morningEnd = submissionValues.morningShift[1];
            } else {
              morningEnd = moment(submissionValues.morningShift[1]);
            }
            
            // Validate that both times are valid
            if (!morningStart.isValid() || !morningEnd.isValid()) {
              throw new Error("Invalid morning shift times");
            }
            
            const morningShiftArray = [
              morningStart.format("HH:mm"),
              morningEnd.format("HH:mm"),
            ];
            formData.append('morningShift', JSON.stringify(morningShiftArray));
          } catch (e) {
            console.error("Error processing morning shift:", e);
            // Fallback values if parsing fails
            formData.append('morningShift', JSON.stringify(["09:00", "13:00"]));
          }
        } else if (key === 'afternoonShift' && submissionValues[key] && submissionValues[key].length === 2) {
          try {
            // Handle both moment objects and raw time values
            let afternoonStart, afternoonEnd;
            if (moment.isMoment(submissionValues.afternoonShift[0])) {
              afternoonStart = submissionValues.afternoonShift[0];
            } else {
              afternoonStart = moment(submissionValues.afternoonShift[0]);
            }
            
            if (moment.isMoment(submissionValues.afternoonShift[1])) {
              afternoonEnd = submissionValues.afternoonShift[1];
            } else {
              afternoonEnd = moment(submissionValues.afternoonShift[1]);
            }
            
            // Validate that both times are valid
            if (!afternoonStart.isValid() || !afternoonEnd.isValid()) {
              throw new Error("Invalid afternoon shift times");
            }
            
            const afternoonShiftArray = [
              afternoonStart.format("HH:mm"),
              afternoonEnd.format("HH:mm"),
            ];
            formData.append('afternoonShift', JSON.stringify(afternoonShiftArray));
          } catch (e) {
            console.error("Error processing afternoon shift:", e);
            // Fallback values if parsing fails
            formData.append('afternoonShift', JSON.stringify(["14:00", "18:00"]));
          }
        } else if (key !== 'photo' && key !== 'mbbsCertificate' && key !== 'internshipCertificate') {
          // For all other fields, convert to string to ensure proper transmission
          formData.append(key, String(submissionValues[key]));
        }
      });

      console.log("FormData prepared, sending request to server...");
      console.log("FormData contents:");
      for (let [key, value] of formData.entries()) {
        console.log(key, value);
      }
      
      // Call the combined endpoint
      console.log("Sending request to /api/user/apply-doctor-combined");
      const response = await axios.post(
        "/api/user/apply-doctor-combined",
        formData,
        {
          headers: {
            'Content-Type': 'multipart/form-data'
          }
        }
      ).catch(error => {
        console.error("Axios error:", error);
        console.error("Error response:", error.response);
        console.error("Error request:", error.request);
        throw error;
      });
      
      dispatch(hideLoading());
      console.log("Server response received:", response.data);
      
      if (response.data.success) {
        const successMessage = response.data?.message || "Application submitted successfully!";
        toast.success(successMessage);
        console.log("Application submitted successfully. Preparing to redirect to login page.");
        // Redirect to login page after 2 seconds
        console.log("Setting up redirect timeout");
        const redirectTimer = setTimeout(() => {
          console.log("Redirecting to login page");
          navigate("/login");
        }, 2000);
        
        // Add a fallback in case the first one doesn't work
        setTimeout(() => {
          if (window.location.pathname !== "/login") {
            console.log("Fallback redirect to login page");
            navigate("/login");
          }
        }, 3000);
      } else {
        const errorMessage = response.data?.message || "Application failed. Please try again.";
        toast.error(errorMessage);
      }
    } catch (error) {
      dispatch(hideLoading());
      console.error("Apply doctor error:", error);
      
      // Handle different types of errors
      if (error.response) {
        console.error("Error response:", error.response.data);
        const errorMessage = error.response.data?.message || "Server error. Please try again.";
        toast.error(errorMessage);
      } else if (error.request) {
        console.error("No response received:", error.request);
        toast.error("No response from server. Please check your connection.");
      } else if (error.message) {
        console.error("Error message:", error.message);
        toast.error(error.message);
      } else {
        console.error("Unknown error:", error);
        toast.error("An error occurred. Please try again.");
      }
    }
  };
  
  const onFinish = async (values) => {
    console.log("Form finished with values:", values);
    
    // Log detailed information about the values
    if (values) {
      console.log("Values type:", typeof values);
      console.log("Values keys:", Object.keys(values));
      
      // Check specific fields
      console.log("Photo:", values.photo);
      console.log("MBBS Certificate:", values.mbbsCertificate);
      console.log("Internship Certificate:", values.internshipCertificate);
      console.log("Morning Shift:", values.morningShift);
      console.log("Afternoon Shift:", values.afternoonShift);
      
      // Check if files are arrays
      if (values.photo) {
        console.log("Photo type:", typeof values.photo);
        console.log("Photo isArray:", Array.isArray(values.photo));
        if (Array.isArray(values.photo)) {
          console.log("Photo length:", values.photo.length);
          if (values.photo.length > 0) {
            console.log("Photo[0]:", values.photo[0]);
          }
        }
      }
      
      // Check shift timings
      if (values.morningShift) {
        console.log("Morning Shift type:", typeof values.morningShift);
        console.log("Morning Shift isArray:", Array.isArray(values.morningShift));
        if (Array.isArray(values.morningShift)) {
          console.log("Morning Shift length:", values.morningShift.length);
          if (values.morningShift.length > 0) {
            console.log("Morning Shift[0]:", values.morningShift[0]);
          }
        }
      }
    }
    
    // Pass values to our direct submit function
    handleFormSubmit(values);
  };
  
  const onFinishFailed = (errorInfo) => {
    console.log("Form validation failed:", errorInfo);
    
    // Check if we have specific error messages
    if (errorInfo && errorInfo.errorFields && errorInfo.errorFields.length > 0) {
      const firstError = errorInfo.errorFields[0];
      if (firstError.errors && firstError.errors.length > 0) {
        console.log("Specific validation error:", firstError.errors[0]);
        console.log("Error field:", firstError.name);
        
        // Provide more specific error message
        const fieldName = firstError.name ? firstError.name.join('.') : 'unknown field';
        const errorMessage = firstError.errors[0];
        toast.error(`Error in ${fieldName}: ${errorMessage}`);
        return;
      }
    }
    
    console.log("General validation error - please check all required fields");
    toast.error("Please fill in all required fields correctly. Check the form for highlighted fields.");
  };
  
  return (
    <div className="authentication">
      <div className="authentication-form card p-3 auth-wide" style={{ display: 'flex', flexDirection: 'row', maxWidth: '1000px' }}>
        {/* Scrolling Side Panel */}
        <div style={{ 
          width: '35%', 
          padding: '20px', 
          background: 'linear-gradient(135deg, #667eea, #764ba2)',
          color: 'white',
          borderRadius: '15px 0 0 15px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          position: 'relative',
          overflow: 'hidden'
        }}>
          <div style={{ 
            position: 'absolute',
            top: 0,
            left: 0,
            width: '100%',
            height: '100%',
            background: 'rgba(0,0,0,0.1)'
          }}></div>
          
          <div style={{ 
            position: 'relative',
            zIndex: 2,
            textAlign: 'center',
            padding: '20px'
          }}>
            <h2 style={{ 
              fontSize: '1.8rem',
              fontWeight: '700',
              marginBottom: '20px',
              textShadow: '0 2px 4px rgba(0,0,0,0.3)'
            }}>
              Welcome to Our Medical Platform
            </h2>
            
            <div style={{
              height: '200px',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'center',
              alignItems: 'center',
              transition: 'all 0.5s ease-in-out'
            }}>
              <h3 style={{ 
                fontSize: '1.3rem',
                fontWeight: '600',
                marginBottom: '15px',
                color: '#fff'
              }}>
                {scrollingContent[currentSlide].title}
              </h3>
              <p style={{ 
                fontSize: '1rem',
                lineHeight: '1.5',
                color: 'rgba(255,255,255,0.9)'
              }}>
                {scrollingContent[currentSlide].description}
              </p>
            </div>
            
            <div style={{ 
              display: 'flex',
              justifyContent: 'center',
              marginTop: '20px'
            }}>
              {scrollingContent.map((_, index) => (
                <div 
                  key={index}
                  style={{
                    width: '10px',
                    height: '10px',
                    borderRadius: '50%',
                    background: index === currentSlide ? 'white' : 'rgba(255,255,255,0.5)',
                    margin: '0 5px',
                    transition: 'all 0.3s ease'
                  }}
                ></div>
              ))}
            </div>
          </div>
        </div>
        
        {/* Form Section */}
        <div style={{ width: '65%', padding: '30px', display: 'flex', flexDirection: 'column', height: '100%' }}>
          <h1 className="card-title">Apply as Doctor</h1>
          <p className="text-center" style={{ marginTop: -8, marginBottom: 16 }}>
            Create your account and apply as a doctor in one step
          </p>
          <div style={{ 
            flex: 1, 
            overflowY: 'auto', 
            paddingRight: '15px',
            maxHeight: 'calc(100vh - 200px)'
          }}>
            <Form 
              form={form}
              layout="vertical" 
              onFinish={onFinish}
              onFinishFailed={onFinishFailed}
              id="apply-doctor-form"
            >
              {/* User Registration Section */}
              <h2 className="card-title mt-3" style={{ fontSize: '1.5rem' }}>Account Information</h2>
              <Row gutter={20}>
                <Col span={8} xs={24} sm={24} lg={8}>
                  <Form.Item
                    required
                    label="First Name"
                    name="firstName"
                    rules={[{ required: true, message: 'Please enter your first name' }]}
                  >
                    <Input placeholder="First Name" />
                  </Form.Item>
                </Col>
                <Col span={8} xs={24} sm={24} lg={8}>
                  <Form.Item
                    required
                    label="Last Name"
                    name="lastName"
                    rules={[{ required: true, message: 'Please enter your last name' }]}
                  >
                    <Input placeholder="Last Name" />
                  </Form.Item>
                </Col>
                <Col span={8} xs={24} sm={24} lg={8}>
                  <Form.Item
                    required
                    label="Email"
                    name="email"
                    rules={[
                      { required: true, message: 'Please input your email!' },
                      { type: 'email', message: 'Please enter a valid email!' }
                    ]}
                  >
                    <Input placeholder="Email" type="email" />
                  </Form.Item>
                </Col>
                <Col span={8} xs={24} sm={24} lg={8}>
                  <Form.Item
                    required
                    label="Age"
                    name="age"
                    rules={[
                      { required: true, message: 'Please input your age!' },
                      { 
                        type: 'number', 
                        min: 1, 
                        message: 'Age must be a positive number!',
                        transform: (value) => {
                          // Convert string to number if needed
                          if (typeof value === 'string') {
                            const num = Number(value);
                            return isNaN(num) ? value : num;
                          }
                          return value;
                        }
                      }
                    ]}
                  >
                    <Input type="number" placeholder="Age" min="1" />
                  </Form.Item>
                </Col>
                <Col span={8} xs={24} sm={24} lg={8}>
                  <Form.Item
                    required
                    label="Phone Number"
                    name="phoneNumber"
                    rules={[
                      { required: true, message: 'Please input your phone number!' },
                      { 
                        pattern: /^[6-9][0-9]{9}$/, 
                        message: 'Phone number must be 10 digits and start with 6, 7, 8, or 9' 
                      }
                    ]}
                  >
                    <Input placeholder="Phone Number" maxLength={10} />
                  </Form.Item>
                </Col>
                <Col span={8} xs={24} sm={24} lg={8}>
                  <Form.Item
                    required
                    label="Gender"
                    name="gender"
                    rules={[{ required: true, message: 'Please select your gender!' }]}
                  >
                    <select className="form-control" style={{ height: '40px', width: '100%' }}>
                      <option value="">Select Gender</option>
                      <option value="male">Male</option>
                      <option value="female">Female</option>
                      <option value="other">Other</option>
                    </select>
                  </Form.Item>
                </Col>
                <Col span={8} xs={24} sm={24} lg={8}>
                  <Form.Item
                    required
                    label="Password"
                    name="password"
                    rules={[
                      { required: true, message: 'Please enter a password' },
                      { min: 6, message: 'Password must be at least 6 characters' }
                    ]}
                  >
                    <Input.Password placeholder="Password" />
                  </Form.Item>
                </Col>
                <Col span={8} xs={24} sm={24} lg={8}>
                  <Form.Item
                    required
                    label="Confirm Password"
                    name="confirmPassword"
                    dependencies={['password']}
                    rules={[
                      { required: true, message: 'Please confirm your password' },
                      ({ getFieldValue }) => ({
                        validator(_, value) {
                          if (!value || getFieldValue('password') === value) {
                            return Promise.resolve();
                          }
                          return Promise.reject(new Error('The two passwords do not match!'));
                        },
                      }),
                    ]}
                  >
                    <Input.Password placeholder="Confirm Password" />
                  </Form.Item>
                </Col>
              </Row>

              <hr />
              
              {/* Doctor Application Section */}
              <h2 className="card-title mt-3" style={{ fontSize: '1.5rem' }}>Personal Information</h2>
              <Row gutter={20}>
                <Col span={8} xs={24} sm={24} lg={8}>
                  <Form.Item
                    required
                    label="Address"
                    name="address"
                    rules={[{ required: true, message: 'Please enter your address' }]}
                  >
                    <Input placeholder="Address" />
                  </Form.Item>
                </Col>
              </Row>

              <hr />
              <h2 className="card-title mt-3" style={{ fontSize: '1.5rem' }}>Professional Information</h2>
              <Row gutter={20}>
                <Col span={8} xs={24} sm={24} lg={8}>
                  <Form.Item
                    required
                    label="Specialization"
                    name="specialization"
                    rules={[{ required: true, message: 'Please enter your specialization' }]}
                  >
                    <Input placeholder="Specialization" />
                  </Form.Item>
                </Col>
                <Col span={8} xs={24} sm={24} lg={8}>
                  <Form.Item
                    required
                    label="Experience"
                    name="experience"
                    rules={[
                      { required: true, message: 'Please enter your experience' },
                      {
                        type: 'number',
                        min: 0,
                        max: 70,
                        message: 'Experience must be a positive number between 0 and 70 years',
                        transform: (value) => {
                          // Convert string to number if needed
                          if (typeof value === 'string') {
                            const num = Number(value);
                            return isNaN(num) ? value : num;
                          }
                          return value;
                        }
                      }
                    ]}
                  >
                    <Input placeholder="Experience (in years)" type="number" min="0" max="70" />
                  </Form.Item>
                </Col>
                <Col span={8} xs={24} sm={24} lg={8}>
                  <Form.Item
                    required
                    label="Fee Per Consultation"
                    name="feePerConsultation"
                    rules={[
                      { required: true, message: 'Please enter consultation fee' },
                      {
                        type: 'number',
                        min: 1,
                        max: 100000,
                        message: 'Fee must be a positive number between 1 and 100000',
                        transform: (value) => {
                          // Convert string to number if needed
                          if (typeof value === 'string') {
                            const num = Number(value);
                            return isNaN(num) ? value : num;
                          }
                          // Also handle the case where value might be empty or undefined
                          if (value === undefined || value === null || value === '') {
                            return value;
                          }
                          return value;
                        }
                      }
                    ]}
                  >
                    <Input placeholder="Fee Per Consultation (₹)" type="number" min="1" max="100000" />
                  </Form.Item>
                </Col>
                <Col span={8} xs={24} sm={24} lg={8}>
                  <Form.Item
                    required
                    label="Morning Shift"
                    name="morningShift"
                    rules={[{ required: true, message: 'Please select your morning shift timings' }]}
                  >
                    <TimePicker.RangePicker format="HH:mm" minuteStep={15} />
                  </Form.Item>
                </Col>
                <Col span={8} xs={24} sm={24} lg={8}>
                  <Form.Item
                    required
                    label="Afternoon Shift"
                    name="afternoonShift"
                    rules={[{ required: true, message: 'Please select your afternoon shift timings' }]}
                  >
                    <TimePicker.RangePicker format="HH:mm" minuteStep={15} />
                  </Form.Item>
                </Col>
                <Col span={8} xs={24} sm={24} lg={8}>
                  <Form.Item
                    required
                    label="Medical College"
                    name="medicalCollege"
                    rules={[{ required: true, message: 'Please enter your medical college' }]}
                  >
                    <Input placeholder="Medical College" />
                  </Form.Item>
                </Col>
                <Col span={8} xs={24} sm={24} lg={8}>
                  <Form.Item
                    required
                    label="Graduation Year"
                    name="graduationYear"
                    rules={[
                      { required: true, message: 'Please enter graduation year' },
                      {
                        type: 'number',
                        min: 1900,
                        max: new Date().getFullYear(),
                        message: `Year must be between 1900 and ${new Date().getFullYear()}`,
                        transform: (value) => {
                          // Convert string to number if needed
                          if (typeof value === 'string') {
                            const num = Number(value);
                            return isNaN(num) ? value : num;
                          }
                          return value;
                        }
                      }
                    ]}
                  >
                    <Input placeholder="Graduation Year" type="number" min="1900" max={new Date().getFullYear()} />
                  </Form.Item>
                </Col>
                <Col span={8} xs={24} sm={24} lg={8}>
                  <Form.Item
                    label="Clinic/Hospital Name"
                    name="clinicName"
                    rules={[{ required: false, message: 'Please enter your clinic or hospital name' }]}
                  >
                    <Input placeholder="Clinic/Hospital Name" />
                  </Form.Item>
                </Col>
              </Row>

              <hr />
              <h2 className="card-title mt-3" style={{ fontSize: '1.5rem' }}>Required Documents</h2>
              <Row gutter={20}>
                <Col span={8} xs={24} sm={24} lg={8}>
                  <Form.Item
                    name="photo"
                    label="Profile Photo"
                    valuePropName="fileList"
                    getValueFromEvent={normFile}
                    rules={[{ required: true, message: 'Please upload your profile photo' }]}
                  >
                    <Upload name="photo" listType="picture" maxCount={1}>
                      <Button icon={<UploadOutlined />}>Upload Photo</Button>
                    </Upload>
                  </Form.Item>
                </Col>
                <Col span={8} xs={24} sm={24} lg={8}>
                  <Form.Item
                    name="mbbsCertificate"
                    label="MBBS Certificate"
                    valuePropName="fileList"
                    getValueFromEvent={normFile}
                    rules={[{ required: true, message: 'Please upload your MBBS certificate' }]}
                  >
                    <Upload name="mbbsCertificate" listType="picture" maxCount={1}>
                      <Button icon={<UploadOutlined />}>Upload MBBS Certificate</Button>
                    </Upload>
                  </Form.Item>
                </Col>
                <Col span={8} xs={24} sm={24} lg={8}>
                  <Form.Item
                    name="internshipCertificate"
                    label="Internship Certificate"
                    valuePropName="fileList"
                    getValueFromEvent={normFile}
                    rules={[{ required: true, message: 'Please upload your internship certificate' }]}
                  >
                    <Upload name="internshipCertificate" listType="picture" maxCount={1}>
                      <Button icon={<UploadOutlined />}>Upload Internship Certificate</Button>
                    </Upload>
                  </Form.Item>
                </Col>
              </Row>
              
              <div className="d-flex justify-content-between mt-4" style={{ 
                position: 'sticky', 
                bottom: 0, 
                backgroundColor: 'white', 
                padding: '15px 0',
                marginTop: '20px',
                borderTop: '1px solid #eee',
                zIndex: 10
              }}>
                <Button 
                  className="secondary-button" 
                  onClick={() => navigate("/login")}
                  style={{ height: '40px', fontSize: '14px' }}
                >
                  BACK TO LOGIN
                </Button>
                <Button 
                  className="primary-button" 
                  htmlType="submit"
                  style={{ height: '40px', fontSize: '14px' }}
                >
                  CREATE ACCOUNT & APPLY
                </Button>
              </div>
            </Form>
          </div>
        </div>
      </div>
    </div>
  );
}

export default ApplyDoctorCombined;