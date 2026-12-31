import React, { useEffect, useState } from "react";
import Layout from "../components/Layout";
import { useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import { showLoading, hideLoading } from "../redux/alertsSlice";
import { toast } from "react-hot-toast";
import axios from "../axiosConfig";
import DoctorForm from "../components/DoctorForm";
import moment from "moment";

function ApplyDoctor() {
  const dispatch = useDispatch();
  const { user } = useSelector((state) => state.user);
  const navigate = useNavigate();

  // Check if user is logged in on component mount
  useEffect(() => {
    console.log("ApplyDoctor - Checking authentication");
    console.log("Token exists:", !!localStorage.getItem("token"));
    console.log("User loaded:", !!user);
    console.log("User data:", user);
    
    if (!localStorage.getItem("token")) {
      toast.error("Please login first to apply as a doctor");
      navigate("/login?next=/apply-doctor");
    }
  }, [navigate, user]);

  // Show loading or message while user data is being fetched
  if (!user) {
    console.log("ApplyDoctor - User not loaded yet, showing loading message");
    return (
      <Layout>
        <div className="authentication">
          <div className="authentication-form card p-3">
            <h1 className="card-title">Loading...</h1>
            <p>Please wait while we load your information.</p>
            <p className="text-secondary">If this takes too long, please try refreshing the page or logging in again.</p>
          </div>
        </div>
      </Layout>
    );
  }
  
  console.log("ApplyDoctor - Rendering form for user:", user.name);

  const onFinish = async (values) => {
    try {
      console.log("Form values:", values);
      console.log("User object:", user);
      dispatch(showLoading());
      
      // Validate user is logged in
      if (!user || !user._id) {
        toast.error("Please login first to apply as a doctor");
        dispatch(hideLoading());
        navigate("/login?next=/apply-doctor");
        return;
      }
      
      // Check if passwords match
      if (values.password !== values.confirmPassword) {
        toast.error("Passwords do not match");
        dispatch(hideLoading());
        return;
      }
      
      // Create FormData object to handle file uploads
      const formData = new FormData();
      
      // Validate and append files first
      if (!values.photo?.[0]?.originFileObj) {
        toast.error("Please upload a profile photo");
        dispatch(hideLoading());
        return;
      }
      if (!values.mbbsCertificate?.[0]?.originFileObj) {
        toast.error("Please upload MBBS certificate");
        dispatch(hideLoading());
        return;
      }
      if (!values.internshipCertificate?.[0]?.originFileObj) {
        toast.error("Please upload internship certificate");
        dispatch(hideLoading());
        return;
      }
      
      // Append files
      formData.append('photo', values.photo[0].originFileObj);
      formData.append('mbbsCertificate', values.mbbsCertificate[0].originFileObj);
      formData.append('internshipCertificate', values.internshipCertificate[0].originFileObj);
      
      // Append text fields
      formData.append('firstName', values.firstName);
      formData.append('lastName', values.lastName);
      formData.append('phoneNumber', values.phoneNumber);
      formData.append('address', values.address);
      formData.append('medicalCollege', values.medicalCollege);
      formData.append('graduationYear', values.graduationYear);
      formData.append('specialization', values.specialization);
      formData.append('experience', values.experience);
      formData.append('feePerConsultation', values.feePerConsultation);
      formData.append('clinicName', values.clinicName || ''); // Add clinicName field
      formData.append('password', values.password);

      // Format and append morning shift
      if (values.morningShift && values.morningShift.length === 2) {
        const morningShift = [
          moment(values.morningShift[0]).format("HH:mm"),
          moment(values.morningShift[1]).format("HH:mm"),
        ];
        formData.append('morningShift', JSON.stringify(morningShift));
      }
      
      // Format and append afternoon shift
      if (values.afternoonShift && values.afternoonShift.length === 2) {
        const afternoonShift = [
          moment(values.afternoonShift[0]).format("HH:mm"),
          moment(values.afternoonShift[1]).format("HH:mm"),
        ];
        formData.append('afternoonShift', JSON.stringify(afternoonShift));
      }

      // Add userId
      formData.append('userId', user._id);

      console.log("FormData contents:");
      for (let [key, value] of formData.entries()) {
        console.log(key, value instanceof File ? `File: ${value.name}` : value);
      }

      const response = await axios.post(
        "/api/user/apply-doctor-account",
        formData,
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem("token")}`,
            'Content-Type': 'multipart/form-data',
          },
        }
      );
      
      dispatch(hideLoading());
      console.log("Server response:", response.data);
      
      if (response.data.success) {
        toast.success(response.data.message);
        // Redirect to login page after 2 seconds
        setTimeout(() => {
          navigate("/login");
        }, 2000);
      } else {
        toast.error(response.data.message || "Application failed");
      }
    } catch (error) {
      dispatch(hideLoading());
      console.error("Apply doctor error:", error);
      console.error("Error response:", error.response);
      
      if (error.response) {
        console.error("Error data:", error.response.data);
        console.error("Error status:", error.response.status);
        toast.error(error.response.data.message || "Something went wrong. Please try again.");
      } else if (error.request) {
        console.error("No response received:", error.request);
        toast.error("No response from server. Please check your connection.");
      } else {
        console.error("Error message:", error.message);
        toast.error("An error occurred: " + error.message);
      }
    }
  };

  return (
    <Layout>
      <div style={{ padding: 24 }}>
        <h1 className="page-title">Apply Doctor</h1>
        <hr />
        <DoctorForm onFinish={onFinish} />
      </div>
    </Layout>
  );
}

export default ApplyDoctor;