import React from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import axios from "../axiosConfig";
import { setUser } from "../redux/userSlice";
import { showLoading, hideLoading } from "../redux/alertsSlice";

function ProtectedRoute(props) {
  const { user } = useSelector((state) => state.user);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const getUser = async () => {
    try {
      dispatch(showLoading())
      const response = await axios.post(
        "/api/user/get-user-info-by-id",
        {},
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem("token")}`,
          },
        }
      );
      dispatch(hideLoading());
      if (response.data.success) {
        dispatch(setUser(response.data.data));
      } else {
        localStorage.clear()
        navigate("/login");
      }
    } catch (error) {
      dispatch(hideLoading());
      localStorage.clear()
      navigate("/login");
    }
  };

  useEffect(() => {
    if (!user) {
      getUser();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user]);

  if (localStorage.getItem("token")) {
    // Role-based redirects and guards
    const path = window.location.pathname;
    
    // Allow /apply-doctor for all logged-in users (they're applying to become doctors)
    if (path === "/apply-doctor") {
      return props.children;
    }
    
    if (user?.isDoctor && path === "/") {
      return <Navigate to="/doctor/dashboard" />;
    }
    if (user?.isAdmin && path === "/") {
      return <Navigate to="/admin/dashboard" />;
    }
    if (!user?.isAdmin && path.startsWith("/admin")) {
      return <Navigate to="/home" />;
    }
    if (!user?.isDoctor && path.startsWith("/doctor")) {
      return <Navigate to="/home" />;
    }
    return props.children;
  } else {
    // If user is not logged in, redirect to login with next parameter
    const path = window.location.pathname;
    if (path === "/apply-doctor") {
      return <Navigate to="/login?next=/apply-doctor" />;
    }
    return <Navigate to="/login" />;
  }
}

export default ProtectedRoute;