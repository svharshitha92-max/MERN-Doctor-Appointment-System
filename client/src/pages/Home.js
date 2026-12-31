import React, { useEffect, useState } from "react";
import axios from "../axiosConfig";
import Layout from "../components/Layout";
import { Col, Row, Button, Form, Input, message, Card, Typography, Radio } from "antd";
import Doctor from "../components/Doctor";
import { useDispatch, useSelector } from "react-redux";
import { showLoading, hideLoading } from "../redux/alertsSlice";
import "./Home.css";

const { Title, Text } = Typography;

function Home() {
  const [doctors, setDoctors] = useState([]);
  const [searchResults, setSearchResults] = useState([]);
  const [searchType, setSearchType] = useState("doctor"); // "doctor" or "specialization"
  const [form] = Form.useForm();
  const dispatch = useDispatch();

  const getData = async () => {
    try {
      dispatch(showLoading())
      
      const token = localStorage.getItem("token");
      console.log("Fetching approved doctors with token:", token ? "Token exists" : "No token");
      
      if (!token) {
        console.log("No token for fetching doctors, redirecting to login");
        // Redirect to login if no token
        window.location.href = "/login";
        return;
      }
      
      const response = await axios.get("/api/user/get-all-approved-doctors", {
        headers: {
          Authorization: "Bearer " + token,
        },
      });
      dispatch(hideLoading())
      console.log("Doctors response:", response);
      if (response.data.success) {
        console.log("Doctors data:", response.data.data);
        setDoctors(response.data.data);
      } else {
        console.log("Failed to fetch doctors:", response.data);
        // If auth failed, redirect to login
        if (response.data?.message?.includes("Auth failed") || response.status === 401) {
          console.log("Auth failed for doctors, redirecting to login");
          localStorage.removeItem("token");
          window.location.href = "/login";
        } else {
          message.error("Failed to load doctors: " + response.data.message);
        }
      }
    } catch (error) {
      dispatch(hideLoading())
      console.error("Error fetching doctors:", error);
      // If it's an auth error, redirect to login
      if (error.response?.status === 401) {
        console.log("401 error for doctors, redirecting to login");
        localStorage.removeItem("token");
        window.location.href = "/login";
      } else {
        message.error("Error loading doctors: " + (error.response?.data?.message || error.message));
      }
    }
  };

  const searchDoctors = async (values) => {
    try {
      console.log("Searching for doctors by name:", values);
      const response = await axios.post("/api/user/search-doctors", { searchTerm: values.searchTerm }, {
        headers: {
          Authorization: "Bearer " + localStorage.getItem("token"),
        },
      });
      console.log("Search doctors response:", response);
      if (response.data.success) {
        console.log("Search results:", response.data.data);
        // Log the structure of the first result for debugging
        if (response.data.data.length > 0) {
          console.log("First doctor object:", response.data.data[0]);
        }
        setSearchResults(response.data.data);
        if (response.data.data.length === 0) {
          // Don't show message when no doctors are found, just show empty results
          console.log("No doctors found matching search criteria");
        }
      } else {
        console.error("Search failed:", response.data.message);
        message.error(response.data.message);
      }
    } catch (error) {
      console.error("Error searching doctors:", error);
      // Don't show error message for search, just show empty results
      setSearchResults([]);
    }
  };

  const searchDoctorsBySpecialization = async (values) => {
    try {
      console.log("Searching for doctors by specialization:", values);
      const response = await axios.post("/api/user/search-doctors-by-specialization", { specialization: values.specialization }, {
        headers: {
          Authorization: "Bearer " + localStorage.getItem("token"),
        },
      });
      console.log("Search doctors by specialization response:", response);
      if (response.data.success) {
        console.log("Search results:", response.data.data);
        // Log the structure of the first result for debugging
        if (response.data.data.length > 0) {
          console.log("First doctor object:", response.data.data[0]);
        }
        setSearchResults(response.data.data);
        if (response.data.data.length === 0) {
          // Don't show message when no doctors are found, just show empty results
          console.log("No doctors found matching specialization criteria");
        }
      } else {
        console.error("Search failed:", response.data.message);
        message.error(response.data.message);
      }
    } catch (error) {
      console.error("Error searching doctors by specialization:", error);
      // Don't show error message for search, just show empty results
      setSearchResults([]);
    }
  };

  const onFinish = async (values) => {
    console.log("Search form submitted:", values, "Search type:", searchType);
    if (searchType === "doctor") {
      console.log("Calling searchDoctors with values:", values);
      await searchDoctors(values);
    } else {
      console.log("Calling searchDoctorsBySpecialization with values:", values);
      await searchDoctorsBySpecialization(values);
    }
  };

  const handleSearchTypeChange = (e) => {
    console.log("Search type changed to:", e.target.value);
    setSearchType(e.target.value);
    form.resetFields();
    setSearchResults([]);
    console.log("Search results cleared");
  };

  useEffect(() => {
    getData();
  }, []);

  // Determine which doctors to display
  const doctorsToDisplay = searchResults.length > 0 ? searchResults : doctors;
  console.log("Displaying doctors:", doctorsToDisplay.length, "search results:", searchResults.length, "total doctors:", doctors.length);
  
  // Log the doctors to display for debugging
  React.useEffect(() => {
    console.log("Doctors to display updated:", doctorsToDisplay);
    if (doctorsToDisplay.length > 0) {
      console.log("First doctor to display:", doctorsToDisplay[0]);
    }
  }, [doctorsToDisplay]);
  
  // Log search results for debugging
  React.useEffect(() => {
    console.log("Search results updated:", searchResults);
    if (searchResults.length > 0) {
      console.log("First search result:", searchResults[0]);
    }
  }, [searchResults]);

  return (
    <Layout>
      <div className="home-page">
        <Title level={1} className="page-title">Find Your Perfect Doctor</Title>
        <hr />
        
        {/* Search Section */}
        <Card className="search-section">
          <Radio.Group 
            onChange={handleSearchTypeChange} 
            value={searchType} 
            style={{ marginBottom: 16 }}
          >
            <Radio.Button value="doctor">Search by Doctor Name</Radio.Button>
            <Radio.Button value="specialization">Search by Specialization</Radio.Button>
          </Radio.Group>
          
          <Form form={form} onFinish={onFinish} layout="vertical">
            {searchType === "doctor" ? (
              <Form.Item 
                name="searchTerm" 
                label="Search doctor" 
                rules={[{ required: true, message: "Please enter doctor name to search!" }]}
              >
                <Input 
                  placeholder="Enter doctor name..." 
                  size="large"
                />
              </Form.Item>
            ) : (
              <Form.Item 
                name="specialization" 
                label="Search by specialization" 
                rules={[{ required: true, message: "Please enter specialization to search!" }]}
              >
                <Input 
                  placeholder="e.g., Cardiology, Dermatology, Orthopedics..." 
                  size="large"
                />
              </Form.Item>
            )}
            <Form.Item>
              <Button type="primary" htmlType="submit" size="large">
                Find Doctors
              </Button>
            </Form.Item>
          </Form>
        </Card>

        {/* Search Results Section */}
        <Card className="recommended-doctors">
          <Title level={2}>
            {searchResults.length > 0 ? `Found ${searchResults.length} Doctor(s)` : 
             searchResults.length === 0 && form.getFieldValue(searchType === "doctor" ? "searchTerm" : "specialization") ? 
             "No doctors found matching your search criteria" : 
             "Available Doctors"}
          </Title>
          {searchResults.length === 0 && form.getFieldValue(searchType === "doctor" ? "searchTerm" : "specialization") && (
            <Text>Try adjusting your search terms or browse all available doctors.</Text>
          )}
        </Card>

        {/* Doctors Section */}
        <div className="doctors-grid">
          <Row gutter={[24, 24]}>
            {doctorsToDisplay.length > 0 ? (
              doctorsToDisplay.map((doctor) => (
                <Col span={8} xs={24} sm={12} lg={8} key={doctor._id}>
                  <Doctor doctor={doctor} />
                </Col>
              ))
            ) : (
              <Col span={24}>
                <div className="no-doctors">
                  <Title level={3}>
                    {form.getFieldValue(searchType === "doctor" ? "searchTerm" : "specialization") 
                      ? "No Doctors Found" 
                      : "No Doctors Available"}
                  </Title>
                  <Text>
                    {form.getFieldValue(searchType === "doctor" ? "searchTerm" : "specialization")
                      ? "Try adjusting your search terms or browse all available doctors."
                      : "There are currently no approved doctors in the system."}
                  </Text>
                </div>
              </Col>
            )}
          </Row>
        </div>
      </div>
    </Layout>
  );
}

export default Home;