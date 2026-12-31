import { Button, Form, Input } from "antd";
import React, { useState } from "react";
import toast from "react-hot-toast";
import { useDispatch } from "react-redux";
import { Link, useNavigate } from "react-router-dom";
import axios from "../axiosConfig";
import { hideLoading, showLoading } from "../redux/alertsSlice";
import "./Authentication.css";

function ForgotPassword() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const [step, setStep] = useState(1); // 1: Enter email, 2: Enter new password
  const [email, setEmail] = useState("");
  const [resetToken, setResetToken] = useState("");

  const onSendResetLink = async (values) => {
    try {
      dispatch(showLoading());
      const response = await axios.post("/api/user/forgot-password", {
        email: values.email,
      });
      dispatch(hideLoading());
      
      if (response.data.success) {
        toast.success(response.data.message);
        setEmail(values.email);
        setResetToken(response.data.resetToken);
        setStep(2);
      } else {
        toast.error(response.data.message);
      }
    } catch (error) {
      dispatch(hideLoading());
      console.error("Forgot password error:", error);
      toast.error(error.response?.data?.message || "Something went wrong");
    }
  };

  const onResetPassword = async (values) => {
    try {
      dispatch(showLoading());
      const response = await axios.post("/api/user/reset-password", {
        email: email,
        resetToken: resetToken,
        newPassword: values.newPassword,
      });
      dispatch(hideLoading());
      
      if (response.data.success) {
        toast.success(response.data.message);
        navigate("/login");
      } else {
        toast.error(response.data.message);
      }
    } catch (error) {
      dispatch(hideLoading());
      console.error("Reset password error:", error);
      toast.error(error.response?.data?.message || "Something went wrong");
    }
  };

  return (
    <div className="authentication">
      <div className="authentication-form card p-3">
        <h1 className="card-title">
          {step === 1 ? "Forgot Password" : "Reset Password"}
        </h1>
        
        {step === 1 ? (
          <Form layout="vertical" onFinish={onSendResetLink}>
            <p className="text-secondary mb-3">
              Enter your email address and we'll send you a reset code.
            </p>
            <Form.Item
              label="Email"
              name="email"
              rules={[
                { required: true, message: "Please enter your email" },
                { type: "email", message: "Please enter a valid email" },
              ]}
            >
              <Input placeholder="Email" />
            </Form.Item>

            <Button
              className="primary-button my-2 full-width-button"
              htmlType="submit"
            >
              SEND RESET CODE
            </Button>

            <Link to="/login" className="anchor mt-2">
              BACK TO LOGIN
            </Link>
          </Form>
        ) : (
          <Form layout="vertical" onFinish={onResetPassword}>
            <p className="text-success mb-3">
              Reset code sent to {email}
            </p>
            <p className="text-secondary mb-3">
              Please check your email for the reset code.
            </p>
            <Form.Item
              label="Reset Code"
              name="resetCode"
              rules={[
                { required: true, message: "Please enter the reset code" },
                {
                  validator: (_, value) => {
                    if (value && value !== resetToken) {
                      return Promise.reject("Invalid reset code");
                    }
                    return Promise.resolve();
                  },
                },
              ]}
            >
              <Input placeholder="Enter reset code" />
            </Form.Item>
            <Form.Item
              label="New Password"
              name="newPassword"
              rules={[
                { required: true, message: "Please enter your new password" },
                { min: 8, message: "Password must be at least 8 characters long" },
                {
                  pattern: /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/,
                  message: "Password must contain at least one uppercase letter, one lowercase letter, one number, and one special character",
                },
              ]}
            >
              <Input.Password placeholder="New Password" />
            </Form.Item>
            <Form.Item
              label="Confirm Password"
              name="confirmPassword"
              dependencies={["newPassword"]}
              rules={[
                { required: true, message: "Please confirm your password" },
                ({ getFieldValue }) => ({
                  validator(_, value) {
                    if (!value || getFieldValue("newPassword") === value) {
                      return Promise.resolve();
                    }
                    return Promise.reject("Passwords do not match");
                  },
                }),
              ]}
            >
              <Input.Password placeholder="Confirm Password" />
            </Form.Item>

            <Button
              className="primary-button my-2 full-width-button"
              htmlType="submit"
            >
              RESET PASSWORD
            </Button>

            <Link to="/login" className="anchor mt-2">
              BACK TO LOGIN
            </Link>
          </Form>
        )}
      </div>
    </div>
  );
}

export default ForgotPassword;
