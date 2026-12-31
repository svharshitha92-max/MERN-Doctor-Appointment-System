import { Button, Col, Form, Input, Row, TimePicker, Typography } from "antd";
import React, { useEffect, useState } from "react";
import Layout from "../../components/Layout";
import { useDispatch, useSelector } from "react-redux";
import { showLoading, hideLoading } from "../../redux/alertsSlice";
import { toast } from "react-hot-toast";
import axios from "../../axiosConfig";
import { useNavigate, useParams } from "react-router-dom";
import DoctorForm from "../../components/DoctorForm";
import moment from "moment";
import "../Profile.css";

const { Title } = Typography;

function Profile() {
  const { user } = useSelector((state) => state.user);
  const params = useParams();
  const [doctor, setDoctor] = useState(null);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const onFinish = async (values) => {
    try {
      dispatch(showLoading());
      // Format morning shift
      let morningShift = null;
      if (values.morningShift && values.morningShift.length === 2) {
        morningShift = [
          moment(values.morningShift[0]).format("HH:mm"),
          moment(values.morningShift[1]).format("HH:mm"),
        ];
      }
      
      // Format afternoon shift
      let afternoonShift = null;
      if (values.afternoonShift && values.afternoonShift.length === 2) {
        afternoonShift = [
          moment(values.afternoonShift[0]).format("HH:mm"),
          moment(values.afternoonShift[1]).format("HH:mm"),
        ];
      }
      
      const response = await axios.post(
        "/api/doctor/update-doctor-profile",
        {
          ...values,
          userId: user._id,
          morningShift: morningShift,
          afternoonShift: afternoonShift,
        },
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem("token")}`,
          },
        }
      );
      dispatch(hideLoading());
      if (response.data.success) {
        toast.success(response.data.message);
        navigate("/");
      } else {
        toast.error(response.data.message);
      }
    } catch (error) {
      dispatch(hideLoading());
      toast.error("Something went wrong");
    }
  };

  const getDoctorData = async () => {
    try {
      dispatch(showLoading());
      const response = await axios.post(
        "/api/doctor/get-doctor-info-by-user-id",
        {
          userId: params.userId,
        },
        {
          headers: {
            Authorization: `Bearer ${localStorage.getItem("token")}`,
          },
        }
      );

      dispatch(hideLoading());
      if (response.data.success) {
        setDoctor(response.data.data);
      }
    } catch (error) {
      console.log(error);
      dispatch(hideLoading());
    }
  };

  useEffect(() => {
    getDoctorData();
  }, []);
  return (
    <Layout>
      <div className="profile-page">
        <Title level={1} className="page-title">Doctor Profile</Title>
        <hr />
        {doctor && <DoctorForm onFinish={onFinish} initialValues={doctor} />}
      </div>
    </Layout>
  );
}

export default Profile;
